package com.uniwa.aircraft.demo.auth.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.uniwa.aircraft.demo.auth.dto.LoginRequest;
import com.uniwa.aircraft.demo.auth.dto.LoginResponse;
import com.uniwa.aircraft.demo.auth.security.JwtAuthenticationFilter;
import com.uniwa.aircraft.demo.auth.service.AuthService;
import com.uniwa.aircraft.demo.config.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
class AuthControllerApiTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private com.uniwa.aircraft.demo.auth.security.JwtService jwtService;

    @MockitoBean
    private com.uniwa.aircraft.demo.auth.service.TokenBlacklistService tokenBlacklistService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void login_validCredentials_returns200WithToken() throws Exception {
        LoginResponse response = new LoginResponse(
                "mock.jwt.token",
                2L,
                "admin_procurement",
                "PROCUREMENT_OFFICER",
                "Αξιωματικός Προμηθειών",
                true,
                false,
                false
        );
        when(authService.login(any(LoginRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin_procurement", "password"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("mock.jwt.token"))
                .andExpect(jsonPath("$.username").value("admin_procurement"))
                .andExpect(jsonPath("$.role").value("PROCUREMENT_OFFICER"));
    }

    @Test
    void login_badCredentials_returns401() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new BadCredentialsException("Λανθασμένο username ή password"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin_procurement", "wrong"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Λανθασμένο username ή password"));
    }

    @Test
    void login_lockedAccount_returns423() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new LockedException("Ο λογαριασμός είναι προσωρινά κλειδωμένος."));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin_commander", "password"))))
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.message").value("Ο λογαριασμός είναι προσωρινά κλειδωμένος."));
    }

    @Test
    void login_blankRequest_returns400() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("", ""))))
                .andExpect(status().isBadRequest());
    }
}