package com.uniwa.aircraft.demo.auth.entity;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class UserTest {

    @Test
    void isLocked_returnsFalseWhenLockedUntilIsNull() {
        User user = new User();
        user.setLockedUntil(null);

        assertFalse(user.isLocked());
    }

    @Test
    void isLocked_returnsFalseWhenLockedUntilIsInThePast() {
        User user = new User();
        user.setLockedUntil(LocalDateTime.now().minusMinutes(1));

        assertFalse(user.isLocked());
    }

    @Test
    void isLocked_returnsTrueWhenLockedUntilIsInTheFuture() {
        User user = new User();
        user.setLockedUntil(LocalDateTime.now().plusMinutes(15));

        assertTrue(user.isLocked());
    }
}