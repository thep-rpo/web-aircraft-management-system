package com.uniwa.aircraft.demo.auth.security;

import com.nimbusds.jwt.JWTClaimsSet;
import com.uniwa.aircraft.demo.auth.entity.Role;
import com.uniwa.aircraft.demo.auth.entity.RoleName;
import com.uniwa.aircraft.demo.auth.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET_B64 = Base64.getEncoder()
            .encodeToString("0123456789ABCDEF0123456789ABCDEF".getBytes());

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(SECRET_B64, 3_600_000L);
    }

    @Test
    void generateAndValidate_domainUser_embedsExpectedClaims() throws Exception {
        Role role = new Role();
        role.setId(2L);
        role.setCode(RoleName.PROCUREMENT_OFFICER);
        role.setName("Αξιωματικός Προμηθειών");

        User user = new User();
        user.setId(10L);
        user.setUsername("admin_procurement");
        user.setRole(role);
        user.setRoleAdmin(true);
        user.setSystemAdmin(false);

        String token = jwtService.generateToken(user);
        assertNotNull(token);

        JWTClaimsSet claims = jwtService.parseAndValidate(token);
        assertNotNull(claims);
        assertEquals("admin_procurement", claims.getSubject());
        assertEquals(10L, claims.getLongClaim("userId"));
        assertEquals("PROCUREMENT_OFFICER", claims.getStringClaim("role"));
        assertEquals(true, claims.getBooleanClaim("isRoleAdmin"));
        assertEquals(false, claims.getBooleanClaim("isSystemAdmin"));
    }

    @Test
    void generateAndValidate_systemAdminWithNullRole_handlesNullRoleGracefully() throws Exception {
        User sysadmin = new User();
        sysadmin.setId(1L);
        sysadmin.setUsername("sysadmin");
        sysadmin.setRole(null);
        sysadmin.setRoleAdmin(false);
        sysadmin.setSystemAdmin(true);

        String token = jwtService.generateToken(sysadmin);
        JWTClaimsSet claims = jwtService.parseAndValidate(token);

        assertNotNull(claims);
        assertEquals("sysadmin", claims.getSubject());
        assertNull(claims.getStringClaim("role"));
        assertEquals(true, claims.getBooleanClaim("isSystemAdmin"));
    }

    @Test
    void parseAndValidate_rejectsExpiredToken() {
        JwtService expiredJwtService = new JwtService(SECRET_B64, -1_000L);
        User user = new User();
        user.setId(1L);
        user.setUsername("sysadmin");

        String expiredToken = expiredJwtService.generateToken(user);

        assertNull(jwtService.parseAndValidate(expiredToken));
    }

    @Test
    void parseAndValidate_rejectsTamperedOrMalformedToken() {
        User user = new User();
        user.setId(1L);
        user.setUsername("sysadmin");

        String validToken = jwtService.generateToken(user);
        String tamperedToken = validToken.substring(0, validToken.length() - 4) + "XXXX";

        assertNull(jwtService.parseAndValidate(tamperedToken));
        assertNull(jwtService.parseAndValidate("not-a-jwt"));
    }
}