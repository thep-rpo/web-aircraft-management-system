package com.uniwa.aircraft.demo.auth.security;

import com.nimbusds.jwt.JWTClaimsSet;
import com.uniwa.aircraft.demo.auth.service.TokenBlacklistService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.text.ParseException;
import java.util.ArrayList;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final TokenBlacklistService tokenBlacklistService;

    public JwtAuthenticationFilter(JwtService jwtService, TokenBlacklistService tokenBlacklistService) {
        this.jwtService = jwtService;
        this.tokenBlacklistService = tokenBlacklistService;
    }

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
        if (tokenBlacklistService.isBlacklisted(token)) {
            filterChain.doFilter(request, response);
            return;
        }

        JWTClaimsSet claims = jwtService.parseAndValidate(token);
        if (claims != null && SecurityContextHolder.getContext().getAuthentication() == null) {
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

        filterChain.doFilter(request, response);
    }
}