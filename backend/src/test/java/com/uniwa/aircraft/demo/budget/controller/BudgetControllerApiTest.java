package com.uniwa.aircraft.demo.budget.controller;

import com.uniwa.aircraft.demo.auth.security.JwtService;
import com.uniwa.aircraft.demo.auth.service.TokenBlacklistService;
import com.uniwa.aircraft.demo.budget.dto.BudgetOverviewResponse;
import com.uniwa.aircraft.demo.budget.service.BudgetService;
import com.uniwa.aircraft.demo.config.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(BudgetController.class)
@Import(SecurityConfig.class)
class BudgetControllerApiTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BudgetService budgetService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private TokenBlacklistService tokenBlacklistService;

    @Test
    @WithMockUser(username = "admin_procurement", roles = {"PROCUREMENT_OFFICER"})
    void getAllBudgets_asProcurementOfficer_returns200AndJsonList() throws Exception {
        BudgetOverviewResponse mockResponse = new BudgetOverviewResponse(
                1L,
                2026,
                new BigDecimal("5000000.00"),
                new BigDecimal("500000.00"),
                new BigDecimal("4500000.00"),
                LocalDate.of(2026, 1, 10),
                LocalDateTime.now(),
                LocalDateTime.now(),
                List.of()
        );

        when(budgetService.getAllBudgets()).thenReturn(List.of(mockResponse));

        mockMvc.perform(get("/api/budgets"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fiscalYear").value(2026))
                .andExpect(jsonPath("$[0].initialAmount").value(5000000.00))
                .andExpect(jsonPath("$[0].reservedAmount").value(500000.00))
                .andExpect(jsonPath("$[0].availableBalance").value(4500000.00));
    }

    @Test
    @WithMockUser(username = "admin_procurement", roles = {"PROCUREMENT_OFFICER"})
    void getBudgetByFiscalYear_asProcurementOfficer_returns200() throws Exception {
        BudgetOverviewResponse mockResponse = new BudgetOverviewResponse(
                1L,
                2026,
                new BigDecimal("5000000.00"),
                new BigDecimal("0.00"),
                new BigDecimal("5000000.00"),
                LocalDate.of(2026, 1, 10),
                LocalDateTime.now(),
                LocalDateTime.now(),
                List.of()
        );

        when(budgetService.getBudgetByFiscalYear(2026)).thenReturn(mockResponse);

        mockMvc.perform(get("/api/budgets/2026"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fiscalYear").value(2026))
                .andExpect(jsonPath("$.availableBalance").value(5000000.00));
    }

    @Test
    @WithMockUser(username = "admin_engineer", roles = {"FLEET_ENGINEER"})
    void getAllBudgets_asUnauthorizedRole_returns403() throws Exception {
        mockMvc.perform(get("/api/budgets"))
                .andExpect(status().isForbidden());
    }

    @Test
    void getAllBudgets_unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/budgets"))
                .andExpect(status().isUnauthorized());
    }
}