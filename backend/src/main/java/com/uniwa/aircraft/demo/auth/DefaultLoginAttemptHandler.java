package com.uniwa.aircraft.demo.auth;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DefaultLoginAttemptHandler implements LoginAttemptHandler {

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
    public void onLoginFailure(User user) {
        // Hook for T-103 (Antonis): increment failedLoginAttempts & lock for 15 mins at >= 3
    }
}