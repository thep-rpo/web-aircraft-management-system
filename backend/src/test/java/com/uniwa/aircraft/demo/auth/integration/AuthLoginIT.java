package com.uniwa.aircraft.demo.auth.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.uniwa.aircraft.demo.TestcontainersConfiguration;
import com.uniwa.aircraft.demo.auth.dto.LoginRequest;
import com.uniwa.aircraft.demo.auth.entity.RoleName;
import com.uniwa.aircraft.demo.auth.entity.User;
import com.uniwa.aircraft.demo.auth.repository.RoleRepository;
import com.uniwa.aircraft.demo.auth.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AuthLoginIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void flywayMigrations_t101_seedRolesAndUsersAccordingToSpec() {
        assertEquals(4, roleRepository.count());
        assertTrue(roleRepository.findByCode(RoleName.PROCUREMENT_OFFICER).isPresent());
        assertTrue(roleRepository.findByCode(RoleName.FLEET_ENGINEER).isPresent());
        assertTrue(roleRepository.findByCode(RoleName.SQUADRON_COMMANDER).isPresent());

        User sysadmin = userRepository.findByUsername("sysadmin").orElseThrow();
        assertTrue(sysadmin.isSystemAdmin());
        assertFalse(sysadmin.isRoleAdmin());
        assertNull(sysadmin.getRole(), "V5 migration must set sysadmin.role_id to NULL");

        User procurement = userRepository.findByUsername("admin_procurement").orElseThrow();
        assertTrue(procurement.isRoleAdmin());
        assertNotNull(procurement.getRole());
        assertEquals(RoleName.PROCUREMENT_OFFICER, procurement.getRole().getCode());
    }

    @Test
    void loginEndpoint_t102_validCredentials_returnsJwtAndAuthenticatesRequests() throws Exception {
        LoginRequest request = new LoginRequest("admin_procurement", "password");

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.username").value("admin_procurement"))
                .andExpect(jsonPath("$.role").value("PROCUREMENT_OFFICER"))
                .andExpect(jsonPath("$.isRoleAdmin").value(true))
                .andExpect(jsonPath("$.isSystemAdmin").value(false))
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        String token = json.get("token").asText();

        // Unauthenticated request to a non-public route returns 401
        mockMvc.perform(get("/api/non-existent-protected-endpoint"))
                .andExpect(status().isUnauthorized());

        // Authenticated request with Bearer JWT passes JwtAuthenticationFilter (reaches 404, not 401/403)
        mockMvc.perform(get("/api/non-existent-protected-endpoint")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    @Test
    void loginEndpoint_t102_invalidPassword_returns401() throws Exception {
        LoginRequest request = new LoginRequest("admin_engineer", "wrong_password");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Wrong username or password"));
    }

    @Test
    void loginEndpoint_t102_blankFields_returns400ValidationError() throws Exception {
        LoginRequest request = new LoginRequest("", "");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loginEndpoint_t102_lockedAccount_returns423() throws Exception {
        User commander = userRepository.findByUsername("admin_commander").orElseThrow();
        commander.setLockedUntil(LocalDateTime.now().plusMinutes(15));
        userRepository.save(commander);

        try {
            LoginRequest request = new LoginRequest("admin_commander", "password");
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isLocked())
                    .andExpect(jsonPath("$.message").exists());
        } finally {
            commander.setLockedUntil(null);
            userRepository.save(commander);
        }
    }
}