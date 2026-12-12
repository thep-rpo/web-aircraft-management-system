package com.uniwa.aircraft.demo.auth.security;

import com.uniwa.aircraft.demo.auth.entity.User;

//(Hook for T-103 failed attempts / 15-min lockout)
public interface LoginAttemptHandler {
    void onLoginSuccess(User user);
    void onLoginFailure(User user);
}