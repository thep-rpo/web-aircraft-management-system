package com.uniwa.aircraft.demo.auth.repository;

import com.uniwa.aircraft.demo.auth.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, Long> {

    Optional<UserSession> findByTokenHash(String tokenHash);

    // Purges session rows whose JWT expiration has already passed to keep user_sessions bounded
    // without requiring a separate scheduled job.
    @Modifying
    @Query("DELETE FROM UserSession s WHERE s.expiresAt < :now")
    int deleteByExpiresAtBefore(@Param("now") LocalDateTime now);
}