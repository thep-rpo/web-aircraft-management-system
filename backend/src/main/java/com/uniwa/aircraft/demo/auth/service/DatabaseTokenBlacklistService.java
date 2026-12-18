package com.uniwa.aircraft.demo.auth.service;

import com.uniwa.aircraft.demo.auth.entity.UserSession;
import com.uniwa.aircraft.demo.auth.repository.UserSessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;

@Service("databaseTokenBlacklistService")
public class DatabaseTokenBlacklistService implements TokenBlacklistService {

    private final UserSessionRepository userSessionRepository;
    private final Duration idleTimeout;

    public DatabaseTokenBlacklistService(
            UserSessionRepository userSessionRepository,
            @Value("${app.session.idle-timeout-minutes:30}") long idleTimeoutMinutes) {
        this.userSessionRepository = userSessionRepository;
        this.idleTimeout = Duration.ofMinutes(idleTimeoutMinutes);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isBlacklisted(String token) {
        return userSessionRepository.findByTokenHash(hashToken(token))
                .map(UserSession::isRevoked)
                .orElse(false);
    }

    @Override
    @Transactional
    public void blacklist(String token, Instant expiresAt) {
        if (expiresAt == null) {
            return;
        }
        LocalDateTime now = nowUtc();
        userSessionRepository.deleteByExpiresAtBefore(now);

        String hash = hashToken(token);
        UserSession session = userSessionRepository.findByTokenHash(hash)
                .orElseGet(() -> new UserSession(hash, toUtcLocalDateTime(expiresAt), now));
        session.setRevoked(true);
        session.setRevokedAt(now);
        userSessionRepository.save(session);
    }

    @Override
    @Transactional
    public void registerSession(String token, Instant expiresAt) {
        if (expiresAt == null) {
            return;
        }
        LocalDateTime now = nowUtc();
        userSessionRepository.deleteByExpiresAtBefore(now);

        String hash = hashToken(token);
        UserSession session = userSessionRepository.findByTokenHash(hash)
                .orElseGet(() -> new UserSession(hash, toUtcLocalDateTime(expiresAt), now));
        session.setExpiresAt(toUtcLocalDateTime(expiresAt));
        session.setLastActivity(now);
        session.setRevoked(false);
        session.setRevokedAt(null);
        userSessionRepository.save(session);
    }

    // Falls back to the JWT issuedAt claim when no session row exists yet,
    // so tokens issued without a stored row still enforce the idle timeout.
    @Override
    @Transactional(readOnly = true)
    public boolean isSessionIdleExpired(String token, Instant issuedAt) {
        LocalDateTime now = nowUtc();
        return userSessionRepository.findByTokenHash(hashToken(token))
                .map(session -> !session.getLastActivity().plus(idleTimeout).isAfter(now))
                .orElseGet(() -> issuedAt != null && !issuedAt.plus(idleTimeout).isAfter(now.toInstant(ZoneOffset.UTC)));
    }

    // Ignores already revoked sessions so a logged-out token cannot refresh
    // lastActivity or reactivate itself.
    @Override
    @Transactional
    public void touchSession(String token, Instant expiresAt) {
        if (expiresAt == null) {
            return;
        }
        LocalDateTime now = nowUtc();
        String hash = hashToken(token);
        UserSession session = userSessionRepository.findByTokenHash(hash)
                .orElseGet(() -> new UserSession(hash, toUtcLocalDateTime(expiresAt), now));
        if (session.isRevoked()) {
            return;
        }
        session.setLastActivity(now);
        userSessionRepository.save(session);
    }

    // Stores a SHA-256 hex digest instead of the raw JWT so tokens are not exposed
    // in the database and always fit the fixed 64-character token_hash column.
    static String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashBytes = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashBytes);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }

    // Uses UTC consistently to prevent timezone drift between the JVM and MariaDB.
    private static LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    private static LocalDateTime toUtcLocalDateTime(Instant instant) {
        return LocalDateTime.ofInstant(instant, ZoneOffset.UTC);
    }
}