package com.uniwa.aircraft.demo.budget;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mariadb.MariaDBContainer;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class BudgetIntegrationTest {

    @Container
    @ServiceConnection
    static MariaDBContainer mariadb = new MariaDBContainer("mariadb:12.3");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void cleanBudgetTables() {
        jdbcTemplate.execute("DELETE FROM budget_logs");
        jdbcTemplate.execute("DELETE FROM budgets");
    }

    @Test
    @WithMockUser(username = "admin_procurement", roles = {"PROCUREMENT_OFFICER"})
    void createAndRetrieveBudget_fullFlowWithBigDecimalAndAuditLog() throws Exception {
        String createPayload = """
                {
                  "fiscalYear": 2026,
                  "initialAmount": 1250000.55,
                  "approvalDate": "2026-01-15",
                  "notes": "Integration test ετήσιου προϋπολογισμού 2026"
                }
                """;

        // 1. Καταχώρηση προϋπολογισμού (POST /api/budgets)
        mockMvc.perform(post("/api/budgets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fiscalYear").value(2026))
                .andExpect(jsonPath("$.initialAmount").value(1250000.55));

        // 2. Προβολή όλων των προϋπολογισμών & επαλήθευση υπολοίπου + Audit Log (GET /api/budgets)
        mockMvc.perform(get("/api/budgets"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].fiscalYear").value(2026))
                .andExpect(jsonPath("$[0].initialAmount").value(1250000.55))
                .andExpect(jsonPath("$[0].reservedAmount").value(0.00))
                .andExpect(jsonPath("$[0].availableBalance").value(1250000.55))
                .andExpect(jsonPath("$[0].logs", hasSize(1)))
                .andExpect(jsonPath("$[0].logs[0].actionType").value("BUDGET_CREATED"))
                .andExpect(jsonPath("$[0].logs[0].amountDelta").value(1250000.55))
                .andExpect(jsonPath("$[0].logs[0].newAmount").value(1250000.55))
                .andExpect(jsonPath("$[0].logs[0].notes").value("Integration test ετήσιου προϋπολογισμού 2026"));

        // 3. Προβολή συγκεκριμένου έτους (GET /api/budgets/2026)
        mockMvc.perform(get("/api/budgets/2026"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fiscalYear").value(2026))
                .andExpect(jsonPath("$.availableBalance").value(1250000.55));
    }

    @Test
    @WithMockUser(username = "admin_procurement", roles = {"PROCUREMENT_OFFICER"})
    void createDuplicateFiscalYear_returnsConflict409() throws Exception {
        String payload = """
                {
                  "fiscalYear": 2027,
                  "initialAmount": 500000.00,
                  "approvalDate": "2026-02-01",
                  "notes": "Πρώτη καταχώρηση"
                }
                """;

        mockMvc.perform(post("/api/budgets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated());

        // Δεύτερη προσπάθεια για το ίδιο έτος 2027 -> πρέπει να απορριφθεί με 409 Conflict
        mockMvc.perform(post("/api/budgets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict());
    }

    @Test
    @WithMockUser(username = "engineer_user", roles = {"FLEET_ENGINEER"})
    void accessBudgetsAsUnauthorizedRole_returnsForbidden403() throws Exception {
        mockMvc.perform(get("/api/budgets"))
                .andExpect(status().isForbidden());

        String payload = """
                {
                  "fiscalYear": 2028,
                  "initialAmount": 100000.00
                }
                """;

        mockMvc.perform(post("/api/budgets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
    }
}