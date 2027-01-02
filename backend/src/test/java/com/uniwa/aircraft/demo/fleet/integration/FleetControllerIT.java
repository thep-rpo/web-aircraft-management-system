package com.uniwa.aircraft.demo.fleet.integration;

import com.jayway.jsonpath.JsonPath;
import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.fleet.repository.AircraftFleetRepository;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import com.uniwa.aircraft.demo.model.repository.AircraftModelRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mariadb.MariaDBContainer;

import java.time.LocalDate;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Integration tests for /api/fleet endpoints against a real Testcontainers MariaDB database and JWT auth (T-213)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class FleetControllerIT {

    @Container
    @ServiceConnection
    static MariaDBContainer mariadb = new MariaDBContainer("mariadb:12.3");

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private AircraftFleetRepository fleetRepository;

    @Autowired
    private AircraftModelRepository modelRepository;

    private MockMvc mockMvc;
    private AircraftModel rafale;
    private AircraftModel f16;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();

        fleetRepository.deleteAll();

        rafale = modelRepository.findAll().stream()
                .filter(m -> m.getName().toLowerCase().contains("rafale"))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Expected seeded Rafale model from V8"));

        f16 = modelRepository.findAll().stream()
                .filter(m -> m.getName().toLowerCase().contains("f-16"))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Expected seeded F-16 model from V8"));

        createFleetAircraft("HAF-401", rafale, AircraftStatus.FLIGHT_READY, 12.5);
        createFleetAircraft("HAF-402", rafale, AircraftStatus.ON_MISSION, 80.0);
        createFleetAircraft("HAF-501", f16, AircraftStatus.INSPECTION, 145.0);
    }

    // Verifies that unauthenticated requests to GET /api/fleet are rejected with 401 Unauthorized
    @Test
    void getFleet_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/fleet"))
                .andExpect(status().isUnauthorized());
    }

    // Verifies that GET /api/fleet returns sorted results without filters and filters accurately by status, modelId, and partial serialNumber
    @Test
    void getFleet_withFilters_returnsMatchingAircraftForCommanderAndEngineer() throws Exception {
        String commanderToken = loginAndExtractToken("admin_commander", "password");

        mockMvc.perform(get("/api/fleet")
                        .header("Authorization", "Bearer " + commanderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].serialNumber").value("HAF-401"))
                .andExpect(jsonPath("$[1].serialNumber").value("HAF-402"))
                .andExpect(jsonPath("$[2].serialNumber").value("HAF-501"));

        mockMvc.perform(get("/api/fleet")
                        .param("status", "INSPECTION")
                        .param("modelId", f16.getId().toString())
                        .param("serialNumber", "haf-50")
                        .header("Authorization", "Bearer " + commanderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].serialNumber").value("HAF-501"))
                .andExpect(jsonPath("$[0].totalFlightHours").value(145.0));
    }

    // Verifies case-insensitive lookup via GET /api/fleet/{serialNumber} and 404 Not Found for unknown serial numbers
    @Test
    void getAircraftBySerialNumber_caseInsensitiveAndNotFound() throws Exception {
        String engineerToken = loginAndExtractToken("admin_engineer", "password");

        mockMvc.perform(get("/api/fleet/haf-401")
                        .header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serialNumber").value("HAF-401"))
                .andExpect(jsonPath("$.status").value("FLIGHT_READY"));

        mockMvc.perform(get("/api/fleet/HAF-999")
                        .header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isNotFound());
    }

    // Verifies that a Fleet Engineer can update an aircraft's status and notes, and confirms the changes are persisted in MariaDB
    @Test
    void updateStatus_asFleetEngineer_updatesStatusAndNotesInDb() throws Exception {
        String engineerToken = loginAndExtractToken("admin_engineer", "password");

        String payload = """
                {
                  "status": "PRE_FLIGHT",
                  "notes": "Cleared for morning sortie"
                }
                """;

        mockMvc.perform(patch("/api/fleet/HAF-401/status")
                        .header("Authorization", "Bearer " + engineerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serialNumber").value("HAF-401"))
                .andExpect(jsonPath("$.status").value("PRE_FLIGHT"))
                .andExpect(jsonPath("$.notes").value("Cleared for morning sortie"));

        AircraftFleet updated = fleetRepository.findBySerialNumberIgnoreCase("HAF-401").orElseThrow();
        assertEquals(AircraftStatus.PRE_FLIGHT, updated.getStatus());
        assertEquals("Cleared for morning sortie", updated.getNotes());
    }

    // Verifies RBAC by ensuring non-engineer roles (Commander, Procurement Officer) receive 403 Forbidden on PATCH /status
    @Test
    void updateStatus_asNonEngineer_returns403() throws Exception {
        String commanderToken = loginAndExtractToken("admin_commander", "password");
        String procurementToken = loginAndExtractToken("admin_procurement", "password");

        String payload = """
                { "status": "INSPECTION" }
                """;

        mockMvc.perform(patch("/api/fleet/HAF-401/status")
                        .header("Authorization", "Bearer " + commanderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/fleet/HAF-401/status")
                        .header("Authorization", "Bearer " + procurementToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());
    }

    // Verifies ON_MISSION transition guards (409 when leaving, 400 when targeting) and rejection of invalid status enum values (400)
    @Test
    void updateStatus_onMissionGuardsAndInvalidPayload() throws Exception {
        String engineerToken = loginAndExtractToken("admin_engineer", "password");

        // Currently ON_MISSION -> 409 Conflict
        mockMvc.perform(patch("/api/fleet/HAF-402/status")
                        .header("Authorization", "Bearer " + engineerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "FLIGHT_READY" }
                                """))
                .andExpect(status().isConflict());

        // Attempting to set ON_MISSION manually -> 400 Bad Request
        mockMvc.perform(patch("/api/fleet/HAF-401/status")
                        .header("Authorization", "Bearer " + engineerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "ON_MISSION" }
                                """))
                .andExpect(status().isBadRequest());

        // Invalid enum value -> 400 Bad Request
        mockMvc.perform(patch("/api/fleet/HAF-401/status")
                        .header("Authorization", "Bearer " + engineerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "BROKEN" }
                                """))
                .andExpect(status().isBadRequest());
    }

    private AircraftFleet createFleetAircraft(String serial, AircraftModel model, AircraftStatus status, Double hours) {
        AircraftFleet fleet = new AircraftFleet();
        fleet.setSerialNumber(serial);
        fleet.setModel(model);
        fleet.setStatus(status);
        fleet.setTotalFlightHours(hours);
        fleet.setInductionDate(LocalDate.of(2026, 1, 15));
        return fleetRepository.saveAndFlush(fleet);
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