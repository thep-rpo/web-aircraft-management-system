package com.uniwa.aircraft.demo.contract.controller;

import com.uniwa.aircraft.demo.auth.security.JwtService;
import com.uniwa.aircraft.demo.auth.service.TokenBlacklistService;
import com.uniwa.aircraft.demo.common.exception.BusinessRuleException;
import com.uniwa.aircraft.demo.config.SecurityConfig;
import com.uniwa.aircraft.demo.contract.dto.ContractResponse;
import com.uniwa.aircraft.demo.contract.entity.ContractStatus;
import com.uniwa.aircraft.demo.contract.service.ContractService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ContractController.class)
@Import(SecurityConfig.class)
class ContractControllerApiTest {

    private static final LocalDate NEXT_YEAR = LocalDate.now().plusYears(1);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ContractService contractService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private TokenBlacklistService tokenBlacklistService;

    @Test
    @WithMockUser(roles = {"PROCUREMENT_OFFICER"})
    void createContract_valid_returns201() throws Exception {
        when(contractService.createContract(any(), any())).thenReturn(new ContractResponse(
                42L, "CTR-2026-00042", 1L, "F-16V Block 70/72", "Lockheed Martin",
                3, 0, new BigDecimal("70000000.00"), new BigDecimal("210000000.00"),
                NEXT_YEAR, ContractStatus.ACTIVE_PENDING_DELIVERY, 2026, LocalDateTime.now()
        ));

        mockMvc.perform(post("/api/contracts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(1, 3, NEXT_YEAR)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contractCode").value("CTR-2026-00042"))
                .andExpect(jsonPath("$.status").value("ACTIVE_PENDING_DELIVERY"))
                .andExpect(jsonPath("$.totalCost").value(210000000.00));
    }

    @Test
    @WithMockUser(roles = {"FLEET_ENGINEER"})
    void createContract_wrongRole_returns403() throws Exception {
        mockMvc.perform(post("/api/contracts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(1, 3, NEXT_YEAR)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(contractService);
    }

    @Test
    @WithMockUser(roles = {"PROCUREMENT_OFFICER"})
    void createContract_pastDateAndZeroQuantity_returns400WithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/contracts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(1, 0, LocalDate.now().minusDays(1))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.details.quantity").exists())
                .andExpect(jsonPath("$.details.deliveryDeadline").exists());

        verifyNoInteractions(contractService);
    }

    @Test
    @WithMockUser(roles = {"PROCUREMENT_OFFICER"})
    void createContract_insufficientBudget_returns422() throws Exception {
        when(contractService.createContract(any(), any()))
                .thenThrow(new BusinessRuleException("INSUFFICIENT_BUDGET", "Ανεπαρκές υπόλοιπο."));

        mockMvc.perform(post("/api/contracts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(1, 3, NEXT_YEAR)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("INSUFFICIENT_BUDGET"));
    }

    private static String body(long modelId, int quantity, LocalDate deadline) {
        return """
                {
                  "modelId": %d,
                  "quantity": %d,
                  "deliveryDeadline": "%s",
                  "draft": false
                }
                """.formatted(modelId, quantity, deadline);
    }
}
