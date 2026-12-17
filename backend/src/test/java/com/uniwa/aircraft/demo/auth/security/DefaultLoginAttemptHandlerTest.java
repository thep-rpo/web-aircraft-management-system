package com.uniwa.aircraft.demo.auth.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DefaultLoginAttemptHandlerTest {

    @Mock
    private UserRepository userRepository;

    private DefaultLoginAttemptHandler handler;

    @BeforeEach
    void setUp() {
        handler = new DefaultLoginAttemptHandler(userRepository);
    }

    // first and second failure login (counter increases by 1 for every failure)
    // counter must be 2
    @Test
    void onLoginFailure_firstAndSecondAttempts_incrementWithoutLocking() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        handler.onLoginFailure(user);
        assertEquals(1, user.getFailedLoginAttempts());
        assertNull(user.getLockedUntil());
        assertFalse(user.isLocked());

        handler.onLoginFailure(user);
        assertEquals(2, user.getFailedLoginAttempts());
        assertNull(user.getLockedUntil());
        assertFalse(user.isLocked());

        verify(userRepository, times(2)).save(user);
    }

    // third failure: the account is locked for 15 minutes
    @Test
    void onLoginFailure_thirdAttempt_locksAccountForFifteenMinutes() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setFailedLoginAttempts(2);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        LocalDateTime before = LocalDateTime.now();
        handler.onLoginFailure(user);
        LocalDateTime after = LocalDateTime.now();

        assertEquals(3, user.getFailedLoginAttempts());
        assertNotNull(user.getLockedUntil());
        assertTrue(user.isLocked());
        assertFalse(user.getLockedUntil().isBefore(before.plusMinutes(15)));
        assertFalse(user.getLockedUntil().isAfter(after.plusMinutes(15)));
        verify(userRepository).save(user);
    }

    // the lock expires (counter = 0)
    // the user failures again (counter = 1)
    @Test
    void onLoginFailure_afterExpiredLock_resetsCounterAndStartsAtOne() {
        User user = new User();
        user.setId(1L);
        user.setUsername("officer1");
        user.setFailedLoginAttempts(3);
        user.setLockedUntil(LocalDateTime.now().minusMinutes(1));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        handler.onLoginFailure(user);

        assertEquals(1, user.getFailedLoginAttempts());
        assertNull(user.getLockedUntil());
        assertFalse(user.isLocked());
        verify(userRepository).save(user);
    }

    // login success (counter = 0)
    @Test
    void onLoginSuccess_resetsAttemptsAndLock() {
        User user = new User();
        user.setId(1L);
        user.setFailedLoginAttempts(2);
        user.setLockedUntil(LocalDateTime.now().minusMinutes(5));

        handler.onLoginSuccess(user);

        assertEquals(0, user.getFailedLoginAttempts());
        assertNull(user.getLockedUntil());
        verify(userRepository).save(user);
    }
}