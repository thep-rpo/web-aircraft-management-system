package com.uniwa.aircraft.demo.auth.service;

import com.nimbusds.jwt.JWTClaimsSet;
import com.uniwa.aircraft.demo.auth.dto.ChangePasswordRequest;
import com.uniwa.aircraft.demo.auth.dto.LoginRequest;
import com.uniwa.aircraft.demo.auth.dto.LoginResponse;
import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;
import com.uniwa.aircraft.demo.auth.security.JwtService;
import com.uniwa.aircraft.demo.auth.security.LoginAttemptHandler;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

// Business logic for login, account lockout, logout, and password changes.
@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS_MSG = "Wrong username or password";
    private static final String ACCOUNT_LOCKED_MSG = "Account is locked for 15 minutes for security reasons.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptHandler loginAttemptHandler;
    private final TokenBlacklistService tokenBlacklistService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            LoginAttemptHandler loginAttemptHandler,
            TokenBlacklistService tokenBlacklistService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttemptHandler = loginAttemptHandler;
        this.tokenBlacklistService = tokenBlacklistService;
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException(INVALID_CREDENTIALS_MSG));

        if (user.isLocked()) {
            throw new LockedException(ACCOUNT_LOCKED_MSG);
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            loginAttemptHandler.onLoginFailure(user);
            boolean lockedNow = userRepository.findById(user.getId()).map(User::isLocked).orElse(user.isLocked());
            if (lockedNow) {
                throw new LockedException(ACCOUNT_LOCKED_MSG);
            }
            throw new BadCredentialsException(INVALID_CREDENTIALS_MSG);
        }

        loginAttemptHandler.onLoginSuccess(user);
        String token = jwtService.generateToken(user);

        // Register the session immediately on login so the idle timeout starts counting
        // even if the user sends no further requests.
        JWTClaimsSet claims = jwtService.parseAndValidate(token);
        Instant expiresAt = (claims != null && claims.getExpirationTime() != null)
                ? claims.getExpirationTime().toInstant()
                : Instant.now().plus(1, ChronoUnit.HOURS);
        tokenBlacklistService.registerSession(token, expiresAt);

        String roleCode = (user.getRole() != null) ? user.getRole().getCode().name() : null;
        String roleName = (user.getRole() != null) ? user.getRole().getName() : "Administrator System";

        return new LoginResponse(
                token,
                user.getId(),
                user.getUsername(),
                roleCode,
                roleName,
                user.isRoleAdmin(),
                user.isSystemAdmin(),
                user.isMustChangePassword()
        );
    }

    public void logout(String token) {
        JWTClaimsSet claims = jwtService.parseAndValidate(token);
        if (claims == null || claims.getExpirationTime() == null) {
            return;
        }
        tokenBlacklistService.blacklist(token, claims.getExpirationTime().toInstant());
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        User user = userRepository.findByUsername(username.trim())
                .orElseThrow(() -> new UsernameNotFoundException("User not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("New password must be different from the current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);
    }
}