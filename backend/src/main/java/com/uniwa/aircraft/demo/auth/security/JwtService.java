package com.uniwa.aircraft.demo.auth.security;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.uniwa.aircraft.demo.auth.entity.User;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.text.ParseException;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

// Digital signature for JWT ID
// Every token has a unique hash in DB
@Service
public class JwtService {

    private final byte[] secretBytes;
    private final long expirationMs;

    public JwtService(
            @Value("${jwt.secret}") String base64Secret,
            @Value("${jwt.expiration-ms}") long expirationMs) {
        this.secretBytes = Base64.getDecoder().decode(base64Secret);
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {
        try {
            Date now = new Date();
            Date expiry = new Date(now.getTime() + expirationMs);
            String roleCode = (user.getRole() != null) ? user.getRole().getCode().name() : null;

            JWTClaimsSet claims = new JWTClaimsSet.Builder()
                    .jwtID(UUID.randomUUID().toString())
                    .subject(user.getUsername())
                    .claim("userId", user.getId())
                    .claim("role", roleCode)
                    .claim("isRoleAdmin", user.isRoleAdmin())
                    .claim("isSystemAdmin", user.isSystemAdmin())
                    .issueTime(now)
                    .expirationTime(expiry)
                    .build();

            SignedJWT signedJWT = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
            signedJWT.sign(new MACSigner(secretBytes));
            return signedJWT.serialize();
        } catch (JOSEException e) {
            throw new IllegalStateException("Failed to sign JWT token", e);
        }
    }


    public JWTClaimsSet parseAndValidate(String token) {
        try {
            SignedJWT signedJWT = SignedJWT.parse(token);
            if (!signedJWT.verify(new MACVerifier(secretBytes))) {
                return null;
            }
            JWTClaimsSet claims = signedJWT.getJWTClaimsSet();
            if (claims.getExpirationTime() == null || claims.getExpirationTime().before(new Date())) {
                return null;
            }
            return claims;
        } catch (ParseException | JOSEException e) {
            return null;
        }
    }
}