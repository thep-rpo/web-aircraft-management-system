package com.uniwa.aircraft.demo.auth.service;

import com.uniwa.aircraft.demo.auth.dto.ChangePasswordRequest;
import com.uniwa.aircraft.demo.auth.dto.LoginRequest;
import com.uniwa.aircraft.demo.auth.dto.LoginResponse;
import com.uniwa.aircraft.demo.auth.entity.Role;
import com.uniwa.aircraft.demo.auth.entity.RoleName;
import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;
import com.uniwa.aircraft.demo.auth.security.JwtService;
import com.uniwa.aircraft.demo.auth.security.LoginAttemptHandler;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import com.nimbusds.jwt.JWTClaimsSet;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
// Unit tests for login and change password
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private LoginAttemptHandler loginAttemptHandler;

    private AuthService authService;

    @Mock
    private TokenBlacklistService tokenBlacklistService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                userRepository,
                passwordEncoder,
                jwtService,
                loginAttemptHandler,
                tokenBlacklistService
        );
    }


    @Test
    void login_whenUsernameDoesNotExist_throwsBadCredentialsWithoutCallingHandler() {
        when(userRepository.findByUsername("unknown")).thenReturn(Optional.empty());

        BadCredentialsException ex = assertThrows(
                BadCredentialsException.class,
                () -> authService.login(new LoginRequest("unknown", "Pass123!"))
        );

        assertEquals("Wrong username or password", ex.getMessage());
        verifyNoInteractions(passwordEncoder, jwtService, loginAttemptHandler);
    }

    @Test
    void login_whenAccountIsLocked_throwsLockedExceptionWithoutCheckingPassword() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setPasswordHash("hashed");
        user.setLockedUntil(LocalDateTime.now().plusMinutes(10));

        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(user));

        LockedException ex = assertThrows(
                LockedException.class,
                () -> authService.login(new LoginRequest("officer1", "Pass123!"))
        );

        assertEquals("Account is locked for 15 minutes for security reasons.", ex.getMessage());
        verifyNoInteractions(passwordEncoder, jwtService, loginAttemptHandler);
    }

    @Test
    void login_whenPasswordIsIncorrectAndNotLockedYet_callsOnLoginFailureAndThrowsBadCredentials() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setPasswordHash("hashed");

        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("WrongPass1!", "hashed")).thenReturn(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        BadCredentialsException ex = assertThrows(
                BadCredentialsException.class,
                () -> authService.login(new LoginRequest("officer1", "WrongPass1!"))
        );

        assertEquals("Wrong username or password", ex.getMessage());
        verify(loginAttemptHandler).onLoginFailure(user);
        verify(loginAttemptHandler, never()).onLoginSuccess(any());
        verifyNoInteractions(jwtService);
    }

    @Test
    void login_whenThirdFailureLocksAccount_throwsLockedExceptionImmediately() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setPasswordHash("hashed");

        User lockedUser = new User();
        lockedUser.setId(1L);
        lockedUser.setUsername("officer1");
        lockedUser.setLockedUntil(LocalDateTime.now().plusMinutes(15));

        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("WrongPass1!", "hashed")).thenReturn(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(lockedUser));

        LockedException ex = assertThrows(
                LockedException.class,
                () -> authService.login(new LoginRequest("officer1", "WrongPass1!"))
        );

        assertEquals("Account is locked for 15 minutes for security reasons.", ex.getMessage());
        verify(loginAttemptHandler).onLoginFailure(user);
        verifyNoInteractions(jwtService);
    }

    @Test
    void login_whenCredentialsAreValidForSystemAdmin_resetsFailuresAndReturnsJwt() {
        User user = new User();
        user.setId(1L);
        user.setUsername("sysadmin");
        user.setPasswordHash("hashed");
        user.setSystemAdmin(true);

        when(userRepository.findByUsername("sysadmin")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("ValidPass1!", "hashed")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token-123");

        LoginResponse response = authService.login(new LoginRequest("sysadmin", "ValidPass1!"));

        LoginResponse expected = new LoginResponse(
                "jwt-token-123",
                1L,
                "sysadmin",
                null,
                "Administrator System",
                false,
                true,
                false
        );
        assertEquals(expected, response);
        verify(loginAttemptHandler).onLoginSuccess(user);
    }

    @Test
    void login_whenUserHasDomainRole_returnsRoleCodeAndNameAndTrimsUsername() {
        Role role = mock(Role.class);
        when(role.getCode()).thenReturn(RoleName.PROCUREMENT_OFFICER);
        when(role.getName()).thenReturn("Procurement Officer");

        User user = new User();
        user.setId(2L);
        user.setUsername("proc_user");
        user.setPasswordHash("hashed");
        user.setRole(role);
        user.setRoleAdmin(true);

        when(userRepository.findByUsername("proc_user")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("ValidPass1!", "hashed")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-domain-token");

        LoginResponse response = authService.login(new LoginRequest("  proc_user  ", "ValidPass1!"));

        LoginResponse expected = new LoginResponse(
                "jwt-domain-token",
                2L,
                "proc_user",
                "PROCUREMENT_OFFICER",
                "Procurement Officer",
                true,
                false,
                false
        );
        assertEquals(expected, response);
        verify(loginAttemptHandler).onLoginSuccess(user);
    }

    @Test
    void changePassword_whenValid_updatesHashClearsMustChangeFlagAndSaves() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setPasswordHash("old-hash");
        user.setMustChangePassword(true);

        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("OldPass1!", "old-hash")).thenReturn(true);
        when(passwordEncoder.matches("NewPass1!", "old-hash")).thenReturn(false);
        when(passwordEncoder.encode("NewPass1!")).thenReturn("new-hash");

        authService.changePassword("officer1", new ChangePasswordRequest("OldPass1!", "NewPass1!"));

        assertEquals("new-hash", user.getPasswordHash());
        assertFalse(user.isMustChangePassword());
        verify(userRepository).save(user);
    }

    @Test
    void changePassword_trimsUsernameBeforeLookup() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setPasswordHash("old-hash");

        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("OldPass1!", "old-hash")).thenReturn(true);
        when(passwordEncoder.matches("NewPass1!", "old-hash")).thenReturn(false);
        when(passwordEncoder.encode("NewPass1!")).thenReturn("new-hash");

        authService.changePassword("  officer1  ", new ChangePasswordRequest("OldPass1!", "NewPass1!"));

        verify(userRepository).save(user);
    }

    @Test
    void changePassword_whenCurrentPasswordIsIncorrect_throwsIllegalArgumentException() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setPasswordHash("old-hash");

        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("WrongOld1!", "old-hash")).thenReturn(false);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> authService.changePassword("officer1", new ChangePasswordRequest("WrongOld1!", "NewPass1!"))
        );

        assertEquals("Current password is incorrect.", ex.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    void changePassword_whenNewPasswordMatchesCurrent_throwsIllegalArgumentException() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setPasswordHash("old-hash");

        when(userRepository.findByUsername("officer1")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("SamePass1!", "old-hash")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> authService.changePassword("officer1", new ChangePasswordRequest("SamePass1!", "SamePass1!"))
        );

        assertEquals("New password must be different from the current password.", ex.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    void changePassword_whenUserNotFound_throwsUsernameNotFoundException() {
        when(userRepository.findByUsername("ghost")).thenReturn(Optional.empty());

        assertThrows(
                UsernameNotFoundException.class,
                () -> authService.changePassword("ghost", new ChangePasswordRequest("OldPass1!", "NewPass1!"))
        );
    }
    
    @Test
    void login_whenCredentialsAreValid_registersSessionWithTokenExpiration() {
        User user = new User();
        user.setId(1L);
        user.setUsername("sysadmin");
        user.setPasswordHash("hashed");
        user.setSystemAdmin(true);

        Instant expectedExpiry = Instant.now().plus(1, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MILLIS);
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .expirationTime(Date.from(expectedExpiry))
                .build();

        when(userRepository.findByUsername("sysadmin")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("ValidPass1!", "hashed")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token-123");
        when(jwtService.parseAndValidate("jwt-token-123")).thenReturn(claims);

        authService.login(new LoginRequest("sysadmin", "ValidPass1!"));

        verify(tokenBlacklistService).registerSession("jwt-token-123", expectedExpiry);
    }

    @Test
    void logout_whenTokenIsValid_blacklistsTokenWithExpiration() {
        Instant expectedExpiry = Instant.now().plus(1, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MILLIS);
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .expirationTime(Date.from(expectedExpiry))
                .build();
        when(jwtService.parseAndValidate("valid.jwt")).thenReturn(claims);

        authService.logout("valid.jwt");

        verify(tokenBlacklistService).blacklist("valid.jwt", expectedExpiry);
    }

    @Test
    void logout_whenTokenIsInvalidOrMissingExpiration_doesNotBlacklist() {
        when(jwtService.parseAndValidate("invalid.jwt")).thenReturn(null);
        when(jwtService.parseAndValidate("no-exp.jwt")).thenReturn(new JWTClaimsSet.Builder().build());

        authService.logout("invalid.jwt");
        authService.logout("no-exp.jwt");

        verifyNoInteractions(tokenBlacklistService);
    }
}