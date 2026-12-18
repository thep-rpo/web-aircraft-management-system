package com.uniwa.aircraft.demo.auth.security;

import com.nimbusds.jwt.JWTClaimsSet;
import com.uniwa.aircraft.demo.auth.service.TokenBlacklistService;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.dao.DataAccessResourceFailureException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private TokenBlacklistService tokenBlacklistService;

    @Mock
    private FilterChain filterChain;

    private JwtAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        filter = new JwtAuthenticationFilter(jwtService, tokenBlacklistService);
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void doFilterInternal_validBearerToken_populatesSecurityContextAuthorities() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer valid.jwt.token");
        MockHttpServletResponse response = new MockHttpServletResponse();

        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject("admin_procurement")
                .claim("role", "PROCUREMENT_OFFICER")
                .claim("isRoleAdmin", true)
                .claim("isSystemAdmin", false)
                .build();

        when(tokenBlacklistService.isBlacklisted("valid.jwt.token")).thenReturn(false);
        when(jwtService.parseAndValidate("valid.jwt.token")).thenReturn(claims);

        filter.doFilterInternal(request, response, filterChain);

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        assertNotNull(auth);
        assertEquals("admin_procurement", auth.getPrincipal());
        assertTrue(auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_PROCUREMENT_OFFICER")));
        assertTrue(auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ROLE_ADMIN")));
        assertFalse(auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SYSTEM_ADMIN")));
        verify(filterChain).doFilter(request, response);
    }

    @Test
    void doFilterInternal_blacklistedToken_doesNotAuthenticate() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer blacklisted.token");
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(tokenBlacklistService.isBlacklisted("blacklisted.token")).thenReturn(true);

        filter.doFilterInternal(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verifyNoInteractions(jwtService);
        verify(filterChain).doFilter(request, response);
    }

    @Test
    void doFilterInternal_missingAuthorizationHeader_leavesContextAnonymous() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilterInternal(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verifyNoInteractions(tokenBlacklistService, jwtService);
        verify(filterChain).doFilter(request, response);
    }
    
    @Test
    void doFilterInternal_idleExpiredToken_leavesContextAnonymousWithoutTouchingSession() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer idle.jwt.token");
        MockHttpServletResponse response = new MockHttpServletResponse();

        Instant issuedAt = Instant.now().minus(40, ChronoUnit.MINUTES).truncatedTo(ChronoUnit.MILLIS);
        Instant expiresAt = Instant.now().plus(20, ChronoUnit.MINUTES).truncatedTo(ChronoUnit.MILLIS);
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject("officer1")
                .issueTime(Date.from(issuedAt))
                .expirationTime(Date.from(expiresAt))
                .build();

        when(tokenBlacklistService.isBlacklisted("idle.jwt.token")).thenReturn(false);
        when(jwtService.parseAndValidate("idle.jwt.token")).thenReturn(claims);
        when(tokenBlacklistService.isSessionIdleExpired("idle.jwt.token", issuedAt)).thenReturn(true);

        filter.doFilterInternal(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(tokenBlacklistService, never()).touchSession(any(), any());
        verify(filterChain).doFilter(request, response);
    }

    @Test
    void doFilterInternal_activeTokenWithExpiration_touchesSessionAndAuthenticates() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer active.jwt.token");
        MockHttpServletResponse response = new MockHttpServletResponse();

        Instant issuedAt = Instant.now().minus(5, ChronoUnit.MINUTES).truncatedTo(ChronoUnit.MILLIS);
        Instant expiresAt = Instant.now().plus(55, ChronoUnit.MINUTES).truncatedTo(ChronoUnit.MILLIS);
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject("officer1")
                .issueTime(Date.from(issuedAt))
                .expirationTime(Date.from(expiresAt))
                .build();

        when(tokenBlacklistService.isBlacklisted("active.jwt.token")).thenReturn(false);
        when(jwtService.parseAndValidate("active.jwt.token")).thenReturn(claims);
        when(tokenBlacklistService.isSessionIdleExpired("active.jwt.token", issuedAt)).thenReturn(false);

        filter.doFilterInternal(request, response, filterChain);

        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        verify(tokenBlacklistService).touchSession("active.jwt.token", expiresAt);
        verify(filterChain).doFilter(request, response);
    }

    @Test
    void doFilterInternal_databaseErrorDuringSessionCheck_returns503AndStopsChain() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer valid.jwt.token");
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(tokenBlacklistService.isBlacklisted("valid.jwt.token"))
                .thenThrow(new DataAccessResourceFailureException("DB down"));

        filter.doFilterInternal(request, response, filterChain);

        assertEquals(503, response.getStatus());
        assertNotNull(response.getContentType());
        assertTrue(response.getContentType().startsWith("application/json"));
        assertEquals(
                "{\"errorCode\":\"DATABASE_ERROR\",\"message\":\"Database connection error.\",\"details\":{}}",
                response.getContentAsString()
        );
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verifyNoInteractions(jwtService, filterChain);
    }
}