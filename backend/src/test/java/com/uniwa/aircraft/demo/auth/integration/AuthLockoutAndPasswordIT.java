package com.uniwa.aircraft.demo.auth.integration;

import com.jayway.jsonpath.JsonPath;
import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;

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

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class AuthLockoutAndPasswordIT {

    @Container
    @ServiceConnection
    static MariaDBContainer mariadb = new MariaDBContainer("mariadb:12.3");

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();

        userRepository.findByUsername("test_t103_user").ifPresent(userRepository::delete);

        User user = new User();
        user.setUsername("test_t103_user");
        user.setPasswordHash(passwordEncoder.encode("InitPass1!"));
        user.setSystemAdmin(true);
        user.setMustChangePassword(true);
        user.setFailedLoginAttempts(0);
        userRepository.save(user);
    }

    @Test
    void login_afterThreeFailedAttempts_locksAccountAndReturns423() throws Exception {
        String wrongLoginPayload = """
                {
                  "username": "test_t103_user",
                  "password": "WrongPassword1!"
                }
                """;

        // 401 Unauthorized (tries 1, 2)
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(wrongLoginPayload))
                    .andExpect(status().isUnauthorized());
        }

        // 423 Locked (try 3)
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongLoginPayload))
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.message").value("Account is locked for 15 minutes for security reasons."));

        String validLoginPayload = """
                {
                  "username": "test_t103_user",
                  "password": "InitPass1!"
                }
                """;

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validLoginPayload))
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.message").value("Account is locked for 15 minutes for security reasons."));
    }

    @Test
    void changePassword_withValidTokenAndStrongPassword_updatesDatabaseAndAllowsNewLogin() throws Exception {
        String token = loginAndExtractToken("test_t103_user", "InitPass1!");

        String changePayload = """
                {
                  "currentPassword": "InitPass1!",
                  "newPassword": "NewStrong1!"
                }
                """;

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password changed successfully."));

        User updated = userRepository.findByUsername("test_t103_user").orElseThrow();
        assertFalse(updated.isMustChangePassword());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "test_t103_user",
                                  "password": "NewStrong1!"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mustChangePassword").value(false));
    }

    @Test
    void changePassword_withWeakNewPassword_returns400() throws Exception {
        String token = loginAndExtractToken("test_t103_user", "InitPass1!");

        String weakPayload = """
                {
                  "currentPassword": "InitPass1!",
                  "newPassword": "weak"
                }
                """;

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(weakPayload))
                .andExpect(status().isBadRequest());
    }

    @Test
    void changePassword_withWrongCurrentPassword_returns400() throws Exception {
        String token = loginAndExtractToken("test_t103_user", "InitPass1!");

        String wrongCurrentPayload = """
                {
                  "currentPassword": "WrongCurrent1!",
                  "newPassword": "NewStrong1!"
                }
                """;

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongCurrentPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Current password is incorrect."));
    }

    @Test
    void login_twoFailuresThenSuccess_resetsCounterAndPreventsLockout() throws Exception {
        String wrongPayload = """
                { "username": "test_t103_user", "password": "WrongPassword1!" }
                """;
        String validPayload = """
                { "username": "test_t103_user", "password": "InitPass1!" }
                """;

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(wrongPayload))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongPayload))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void login_whenUsernameDoesNotExist_returns401WithSameMessage() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "username": "non_existent_user", "password": "AnyPassword1!" }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Wrong username or password"));
    }

    @Test
    void changePassword_withoutToken_returns401() throws Exception {
        mockMvc.perform(post("/api/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "currentPassword": "InitPass1!", "newPassword": "NewStrong1!" }
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void changePassword_withWhitespaceInPassword_returns400() throws Exception {
        String token = loginAndExtractToken("test_t103_user", "InitPass1!");

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "currentPassword": "InitPass1!", "newPassword": "Abcd 1234!" }
                                """))
                .andExpect(status().isBadRequest());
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
}