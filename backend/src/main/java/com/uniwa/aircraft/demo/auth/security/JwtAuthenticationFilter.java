package com.uniwa.aircraft.demo.auth.security;

import com.nimbusds.jwt.JWTClaimsSet;
import com.uniwa.aircraft.demo.auth.service.TokenBlacklistService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.TransactionException;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.text.ParseException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);
    private static final String DATABASE_ERROR_JSON =
            "{\"errorCode\":\"DATABASE_ERROR\",\"message\":\"Database connection error.\",\"details\":{}}";

    private final JwtService jwtService;
    private final TokenBlacklistService tokenBlacklistService;

    public JwtAuthenticationFilter(JwtService jwtService, TokenBlacklistService tokenBlacklistService) {
        this.jwtService = jwtService;
        this.tokenBlacklistService = tokenBlacklistService;
    }

    // Validates the Bearer JWT, checks revocation and idle timeout, and populates SecurityContext.
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);
        try {
            if (!tokenBlacklistService.isBlacklisted(token)) {
                JWTClaimsSet claims = jwtService.parseAndValidate(token);
                if (claims != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                    Instant issuedAt = (claims.getIssueTime() != null) ? claims.getIssueTime().toInstant() : null;
                    if (!tokenBlacklistService.isSessionIdleExpired(token, issuedAt)) {
                        Instant expiresAt = (claims.getExpirationTime() != null)
                                ? claims.getExpirationTime().toInstant()
                                : null;
                        if (expiresAt != null) {
                            tokenBlacklistService.touchSession(token, expiresAt);
                        }

                        try {
                            String username = claims.getSubject();
                            String role = claims.getStringClaim("role");
                            Boolean isRoleAdmin = claims.getBooleanClaim("isRoleAdmin");
                            Boolean isSystemAdmin = claims.getBooleanClaim("isSystemAdmin");

                            List<SimpleGrantedAuthority> authorities = new ArrayList<>();
                            if (role != null) {
                                authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
                            }
                            if (Boolean.TRUE.equals(isRoleAdmin)) {
                                authorities.add(new SimpleGrantedAuthority("ROLE_ROLE_ADMIN"));
                            }
                            if (Boolean.TRUE.equals(isSystemAdmin)) {
                                authorities.add(new SimpleGrantedAuthority("ROLE_SYSTEM_ADMIN"));
                            }

                            UsernamePasswordAuthenticationToken authToken =
                                    new UsernamePasswordAuthenticationToken(username, null, authorities);
                            authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                            SecurityContextHolder.getContext().setAuthentication(authToken);
                        } catch (ParseException ignored) {
                            // Invalid claim format -> leave unauthenticated
                        }
                    }
                }
            }
        } catch (DataAccessException | TransactionException ex) {
            // Security filters run outside @RestControllerAdvice, so DB failures during session
            // checks must be written directly as a clean 503 JSON response.
            log.error("Database error during JWT session validation", ex);
            SecurityContextHolder.clearContext();
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write(DATABASE_ERROR_JSON);
            return;
        }

        filterChain.doFilter(request, response);
    }
}