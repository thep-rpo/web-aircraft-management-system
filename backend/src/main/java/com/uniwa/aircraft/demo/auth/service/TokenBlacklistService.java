package com.uniwa.aircraft.demo.auth.service;

public interface TokenBlacklistService {
    boolean isBlacklisted(String token);
}