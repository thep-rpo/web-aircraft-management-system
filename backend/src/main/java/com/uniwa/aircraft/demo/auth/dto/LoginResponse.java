package com.uniwa.aircraft.demo.auth.dto;

public record LoginResponse(
        String token,
        Long userId,
        String username,
        String role,
        String roleDescription,
        boolean isRoleAdmin,
        boolean isSystemAdmin,
        boolean mustChangePassword
) {}