package com.uniwa.aircraft.demo.auth;

import com.uniwa.aircraft.demo.TestcontainersConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@Transactional
class UserManagementIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUpMockMvc() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    private String loginAndGetToken(String username, String password) throws Exception {
        String body = """
                {
                  "username": "%s",
                  "password": "%s"
                }
                """.formatted(username, password);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        String responseJson = result.getResponse().getContentAsString();
        Matcher matcher = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"").matcher(responseJson);
        if (!matcher.find()) {
            throw new IllegalStateException("Token not found in login response: " + responseJson);
        }
        return matcher.group(1);
    }

    @Test
    void unauthenticatedRequestToUsers_returns401() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void sysAdmin_canListAllUsersAndCreateUserInAnyRole() throws Exception {
        String token = loginAndGetToken("sysadmin", "password");

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(4))));

        String createPayload = """
                {
                  "username": "test_engineer_01",
                  "password": "StrongPass1!",
                  "roleCode": "FLEET_ENGINEER",
                  "roleAdmin": false,
                  "systemAdmin": false
                }
                """;

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("test_engineer_01"))
                .andExpect(jsonPath("$.roleCode").value("FLEET_ENGINEER"))
                .andExpect(jsonPath("$.mustChangePassword").value(true));
    }

    @Test
    void roleAdmin_canCreateUserInOwnRole_butForbiddenForOtherRoles() throws Exception {
        String token = loginAndGetToken("admin_procurement", "password");

        String validPayload = """
                {
                  "username": "proc_staff_01",
                  "password": "StrongPass1!",
                  "roleCode": "PROCUREMENT_OFFICER"
                }
                """;

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                // .andDo(org.springframework.test.web.servlet.result.MockMvcResultHandlers.print()) // Debugging for solving ROLE_ROLE problem
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.roleCode").value("PROCUREMENT_OFFICER"));

        String forbiddenPayload = """
                {
                  "username": "pilot_01",
                  "password": "StrongPass1!",
                  "roleCode": "SQUADRON_COMMANDER"
                }
                """;

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(forbiddenPayload))
                .andExpect(status().isForbidden());
    }

    @Test
    void weakPassword_returns400BadRequest() throws Exception {
        String token = loginAndGetToken("sysadmin", "password");

        String weakPasswordPayload = """
                {
                  "username": "weak_user",
                  "password": "123",
                  "roleCode": "FLEET_ENGINEER"
                }
                """;

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(weakPasswordPayload))
                .andExpect(status().isBadRequest());
    }
}