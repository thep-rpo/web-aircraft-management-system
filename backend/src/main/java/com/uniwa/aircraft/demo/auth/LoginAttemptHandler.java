package com.uniwa.aircraft.demo.auth;
//(Hook for T-103 failed attempts / 15-min lockout)
public interface LoginAttemptHandler {
    void onLoginSuccess(User user);
    void onLoginFailure(User user);
}