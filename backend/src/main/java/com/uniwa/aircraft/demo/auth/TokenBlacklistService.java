package com.uniwa.aircraft.demo.auth;

public interface TokenBlacklistService {
    boolean isBlacklisted(String token);
}