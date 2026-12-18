package com.uniwa.aircraft.demo.auth.service;

import java.time.Instant;

/*
Check and cancel JWT tokens
Check for inactivity or activity of session 
*/
public interface TokenBlacklistService {

    boolean isBlacklisted(String token);

    default void blacklist(String token, Instant expiresAt) {}

    default void registerSession(String token, Instant expiresAt) {}

    default boolean isSessionIdleExpired(String token, Instant issuedAt) {
        return false;
    }

    default void touchSession(String token, Instant expiresAt) {}
}
