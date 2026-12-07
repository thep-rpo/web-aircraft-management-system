package com.uniwa.aircraft.demo.auth;

import com.uniwa.aircraft.demo.auth.dto.LoginRequest;
import com.uniwa.aircraft.demo.auth.dto.LoginResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptHandler loginAttemptHandler;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            LoginAttemptHandler loginAttemptHandler) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttemptHandler = loginAttemptHandler;
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException("Λανθασμένο username ή password"));

        if (user.isLocked()) {
            throw new LockedException("Ο λογαριασμός είναι προσωρινά κλειδωμένος λόγω πολλαπλών αποτυχημένων προσπαθειών.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            loginAttemptHandler.onLoginFailure(user);
            throw new BadCredentialsException("Λανθασμένο username ή password");
        }

        loginAttemptHandler.onLoginSuccess(user);
        String token = jwtService.generateToken(user);

        String roleCode = (user.getRole() != null) ? user.getRole().getCode().name() : null;
        String roleName = (user.getRole() != null) ? user.getRole().getName() : "Administrator Συστήματος";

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
}