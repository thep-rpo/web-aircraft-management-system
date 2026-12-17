package com.uniwa.aircraft.demo.auth.security;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;

import java.time.LocalDateTime;

@Component
public class DefaultLoginAttemptHandler implements LoginAttemptHandler {

	// Failure and locked account
    static final int MAX_FAILED_ATTEMPTS = 3;
    static final int LOCK_DURATION_MINUTES = 15;

    private final UserRepository userRepository;

    public DefaultLoginAttemptHandler(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public void onLoginSuccess(User user) {
        if (user.getFailedLoginAttempts() > 0 || user.getLockedUntil() != null) {
            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
            userRepository.save(user);
        }
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onLoginFailure(User user) {
        User target = (user.getId() != null)
                ? userRepository.findById(user.getId()).orElse(user)
                : user;

        LocalDateTime now = LocalDateTime.now();

        if (target.getLockedUntil() != null && !target.getLockedUntil().isAfter(now)) {
            target.setFailedLoginAttempts(0);
            target.setLockedUntil(null);
        }

        int attempts = target.getFailedLoginAttempts() + 1;
        target.setFailedLoginAttempts(attempts);

        if (attempts >= MAX_FAILED_ATTEMPTS) {
            target.setLockedUntil(now.plusMinutes(LOCK_DURATION_MINUTES));
        }

        userRepository.save(target);
    }
}