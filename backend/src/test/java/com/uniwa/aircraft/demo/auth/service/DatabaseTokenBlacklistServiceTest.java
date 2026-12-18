package com.uniwa.aircraft.demo.auth.service;

import com.uniwa.aircraft.demo.auth.entity.UserSession;
import com.uniwa.aircraft.demo.auth.repository.UserSessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DatabaseTokenBlacklistServiceTest {

    @Mock
    private UserSessionRepository userSessionRepository;

    private DatabaseTokenBlacklistService service;

    @BeforeEach
    void setUp() {
        service = new DatabaseTokenBlacklistService(userSessionRepository, 30L);
    }

    @Test
    void blacklist_marksTokenAsRevokedAndPurgesExpiredSessions() {
        String token = "jwt-to-revoke";
        Instant expiresAt = Instant.now().plus(Duration.ofHours(1));
        String hash = DatabaseTokenBlacklistService.hashToken(token);
        UserSession existing = new UserSession(
                hash,
                LocalDateTime.ofInstant(expiresAt, ZoneOffset.UTC),
                LocalDateTime.now(ZoneOffset.UTC)
        );
        when(userSessionRepository.findByTokenHash(hash)).thenReturn(Optional.of(existing));

        service.blacklist(token, expiresAt);

        assertTrue(existing.isRevoked());
        assertNotNull(existing.getRevokedAt());
        verify(userSessionRepository).deleteByExpiresAtBefore(any(LocalDateTime.class));
        verify(userSessionRepository).save(existing);
    }

    @Test
    void isBlacklisted_returnsTrueForRevokedSession() {
        String token = "revoked-token";
        String hash = DatabaseTokenBlacklistService.hashToken(token);
        UserSession revokedSession = new UserSession(
                hash,
                LocalDateTime.now(ZoneOffset.UTC).plusHours(1),
                LocalDateTime.now(ZoneOffset.UTC)
        );
        revokedSession.setRevoked(true);
        when(userSessionRepository.findByTokenHash(hash)).thenReturn(Optional.of(revokedSession));

        assertTrue(service.isBlacklisted(token));
    }

    @Test
    void isBlacklisted_whenTokenIsActiveOrUnknown_returnsFalse() {
        String activeToken = "active-token";
        String activeHash = DatabaseTokenBlacklistService.hashToken(activeToken);
        UserSession activeSession = new UserSession(
                activeHash,
                LocalDateTime.now(ZoneOffset.UTC).plusHours(1),
                LocalDateTime.now(ZoneOffset.UTC)
        );
        when(userSessionRepository.findByTokenHash(activeHash)).thenReturn(Optional.of(activeSession));
        when(userSessionRepository.findByTokenHash(DatabaseTokenBlacklistService.hashToken("other-token")))
                .thenReturn(Optional.empty());

        assertFalse(service.isBlacklisted(activeToken));
        assertFalse(service.isBlacklisted("other-token"));
    }

    @Test
    void blacklist_whenExpiresAtIsNull_doesNothing() {
        service.blacklist("token-without-expiry", null);

        verifyNoInteractions(userSessionRepository);
    }

    @Test
    void registerSession_resetsRevokedStateUpdatesActivityAndPurgesExpired() {
        String token = "new-jwt";
        String hash = DatabaseTokenBlacklistService.hashToken(token);
        Instant expiresAt = Instant.now().plus(Duration.ofHours(1));
        LocalDateTime oldTime = LocalDateTime.now(ZoneOffset.UTC).minusMinutes(25);
        UserSession session = new UserSession(hash, oldTime.plusHours(1), oldTime);
        session.setRevoked(true);
        session.setRevokedAt(oldTime);
        when(userSessionRepository.findByTokenHash(hash)).thenReturn(Optional.of(session));

        service.registerSession(token, expiresAt);

        assertFalse(session.isRevoked());
        assertNull(session.getRevokedAt());
        assertTrue(session.getLastActivity().isAfter(oldTime));
        verify(userSessionRepository).deleteByExpiresAtBefore(any(LocalDateTime.class));
        verify(userSessionRepository).save(session);
    }

    @Test
    void isSessionIdleExpired_whenLastActivityExceedsTimeout_returnsTrue() {
        String token = "idle-token";
        String hash = DatabaseTokenBlacklistService.hashToken(token);
        LocalDateTime expiredActivity = LocalDateTime.now(ZoneOffset.UTC).minusMinutes(31);
        UserSession session = new UserSession(hash, LocalDateTime.now(ZoneOffset.UTC).plusHours(1), expiredActivity);
        when(userSessionRepository.findByTokenHash(hash)).thenReturn(Optional.of(session));

        assertTrue(service.isSessionIdleExpired(token, Instant.now()));
    }

    @Test
    void isSessionIdleExpired_whenLastActivityWithinTimeout_returnsFalse() {
        String token = "active-token";
        String hash = DatabaseTokenBlacklistService.hashToken(token);
        LocalDateTime recentActivity = LocalDateTime.now(ZoneOffset.UTC).minusMinutes(5);
        UserSession session = new UserSession(hash, LocalDateTime.now(ZoneOffset.UTC).plusHours(1), recentActivity);
        when(userSessionRepository.findByTokenHash(hash)).thenReturn(Optional.of(session));

        assertFalse(service.isSessionIdleExpired(token, Instant.now().minus(Duration.ofMinutes(40))));
    }

    @Test
    void isSessionIdleExpired_whenSessionMissing_fallsBackToIssuedAt() {
        String token = "missing-token";
        when(userSessionRepository.findByTokenHash(DatabaseTokenBlacklistService.hashToken(token)))
                .thenReturn(Optional.empty());

        assertTrue(service.isSessionIdleExpired(token, Instant.now().minus(Duration.ofMinutes(31))));
        assertFalse(service.isSessionIdleExpired(token, Instant.now().minus(Duration.ofMinutes(5))));
    }

    @Test
    void touchSession_whenActive_updatesLastActivityAndSaves() {
        String token = "active-token";
        String hash = DatabaseTokenBlacklistService.hashToken(token);
        LocalDateTime oldActivity = LocalDateTime.now(ZoneOffset.UTC).minusMinutes(20);
        UserSession session = new UserSession(hash, LocalDateTime.now(ZoneOffset.UTC).plusHours(1), oldActivity);
        when(userSessionRepository.findByTokenHash(hash)).thenReturn(Optional.of(session));

        service.touchSession(token, Instant.now().plus(Duration.ofHours(1)));

        assertTrue(session.getLastActivity().isAfter(oldActivity));
        verify(userSessionRepository).save(session);
    }

    @Test
    void touchSession_whenRevoked_doesNotUpdateOrSave() {
        String token = "revoked-token";
        String hash = DatabaseTokenBlacklistService.hashToken(token);
        LocalDateTime oldActivity = LocalDateTime.now(ZoneOffset.UTC).minusMinutes(20);
        UserSession session = new UserSession(hash, LocalDateTime.now(ZoneOffset.UTC).plusHours(1), oldActivity);
        session.setRevoked(true);
        when(userSessionRepository.findByTokenHash(hash)).thenReturn(Optional.of(session));

        service.touchSession(token, Instant.now().plus(Duration.ofHours(1)));

        assertEquals(oldActivity, session.getLastActivity());
        verify(userSessionRepository, never()).save(any());
    }

    @Test
    void hashToken_returnsDeterministic64CharHexDifferentFromRawToken() {
        String raw = "sample.jwt.token";
        String hash1 = DatabaseTokenBlacklistService.hashToken(raw);
        String hash2 = DatabaseTokenBlacklistService.hashToken(raw);

        assertEquals(64, hash1.length());
        assertEquals(hash1, hash2);
        assertNotEquals(raw, hash1);
    }
}