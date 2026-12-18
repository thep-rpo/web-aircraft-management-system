package com.uniwa.aircraft.demo.auth.integration;

import com.jayway.jsonpath.JsonPath;
import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.entity.UserSession;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;
import com.uniwa.aircraft.demo.auth.repository.UserSessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mariadb.MariaDBContainer;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class AuthLogoutAndSessionIT {

    @Container
    @ServiceConnection
    static MariaDBContainer mariadb = new MariaDBContainer("mariadb:12.3");

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserSessionRepository userSessionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();

        userSessionRepository.deleteAll();
        userRepository.findByUsername("test_t104_user").ifPresent(userRepository::delete);

        User user = new User();
        user.setUsername("test_t104_user");
        user.setPasswordHash(passwordEncoder.encode("InitPass1!"));
        user.setSystemAdmin(true);
        user.setMustChangePassword(false);
        user.setFailedLoginAttempts(0);
        userRepository.save(user);
    }

    @Test
    void logout_withoutToken_returns401() throws Exception {
        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logout_withValidToken_returns200AndMarksSessionRevokedInDb() throws Exception {
        String token = loginAndExtractToken("test_t104_user", "InitPass1!");
        String tokenHash = sha256Hex(token);

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Logged out successfully."));

        assertTrue(userSessionRepository.findByTokenHash(token).isEmpty());
        UserSession session = userSessionRepository.findByTokenHash(tokenHash).orElseThrow();
        assertTrue(session.isRevoked());
        assertNotNull(session.getRevokedAt());
    }

    @Test
    void reusingTokenAfterLogout_returns401() throws Exception {
        String token = loginAndExtractToken("test_t104_user", "InitPass1!");

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/session/keep-alive")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void immediateReloginAfterLogout_issuesNewUniqueValidToken() throws Exception {
        String firstToken = loginAndExtractToken("test_t104_user", "InitPass1!");

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + firstToken))
                .andExpect(status().isOk());

        String secondToken = loginAndExtractToken("test_t104_user", "InitPass1!");
        assertNotEquals(firstToken, secondToken);

        mockMvc.perform(post("/api/auth/session/keep-alive")
                        .header("Authorization", "Bearer " + secondToken))
                .andExpect(status().isOk());
    }

    @Test
    void session_whenIdleTimeoutExceeded_returns401() throws Exception {
        String token = loginAndExtractToken("test_t104_user", "InitPass1!");
        UserSession session = userSessionRepository.findByTokenHash(sha256Hex(token)).orElseThrow();
        session.setLastActivity(LocalDateTime.now(ZoneOffset.UTC).minusMinutes(31));
        userSessionRepository.save(session);

        mockMvc.perform(post("/api/auth/session/keep-alive")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void keepAlive_whenSessionActive_refreshesLastActivityInDatabase() throws Exception {
        String token = loginAndExtractToken("test_t104_user", "InitPass1!");
        UserSession session = userSessionRepository.findByTokenHash(sha256Hex(token)).orElseThrow();
        LocalDateTime olderActivity = LocalDateTime.now(ZoneOffset.UTC).minusMinutes(10);
        session.setLastActivity(olderActivity);
        userSessionRepository.save(session);

        mockMvc.perform(post("/api/auth/session/keep-alive")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Session extended."));

        UserSession refreshed = userSessionRepository.findByTokenHash(sha256Hex(token)).orElseThrow();
        assertTrue(refreshed.getLastActivity().isAfter(olderActivity));
    }

    @Test
    void login_purgesExpiredSessionsFromDatabase() throws Exception {
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        String expiredHash = "0".repeat(64);
        userSessionRepository.save(new UserSession(
                expiredHash,
                nowUtc.minusMinutes(5),
                nowUtc.minusMinutes(65)
        ));

        String token = loginAndExtractToken("test_t104_user", "InitPass1!");

        assertTrue(userSessionRepository.findByTokenHash(expiredHash).isEmpty());
        assertTrue(userSessionRepository.findByTokenHash(sha256Hex(token)).isPresent());
    }

    private String loginAndExtractToken(String username, String password) throws Exception {
        String loginPayload = """
                {
                  "username": "%s",
                  "password": "%s"
                }
                """.formatted(username, password);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andReturn();

        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private static String sha256Hex(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}