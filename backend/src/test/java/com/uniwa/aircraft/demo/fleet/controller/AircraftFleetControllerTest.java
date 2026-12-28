package com.uniwa.aircraft.demo.fleet.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.uniwa.aircraft.demo.auth.security.JwtService;
import com.uniwa.aircraft.demo.auth.service.TokenBlacklistService;
import com.uniwa.aircraft.demo.common.exception.DuplicateResourceException;
import com.uniwa.aircraft.demo.common.exception.GlobalExceptionHandler;
import com.uniwa.aircraft.demo.fleet.dto.FleetAircraftResponse;
import com.uniwa.aircraft.demo.fleet.dto.FleetInductionRequest;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.fleet.service.AircraftFleetService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AircraftFleetController.class)
@Import(GlobalExceptionHandler.class)
@EnableMethodSecurity
class AircraftFleetControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    @MockitoBean
    private AircraftFleetService fleetService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private TokenBlacklistService tokenBlacklistService;

    // 1. Επιτυχής δημιουργία -> 201 Created
    @Test
    @WithMockUser(roles = "FLEET_ENGINEER")
    void shouldReturn201WhenValidRequest() throws Exception {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-410", 1L, 0.0, LocalDate.of(2026, 12, 20), "Initial delivery"
        );
        FleetAircraftResponse response = new FleetAircraftResponse(
                100L, "HAF-410", 1L, "Rafale F3R", "Dassault Aviation",
                AircraftStatus.FLIGHT_READY, 0.0, LocalDate.of(2026, 12, 20),
                "Initial delivery", LocalDateTime.now(), LocalDateTime.now()
        );

        when(fleetService.inductAircraft(any(FleetInductionRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/fleet")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(100L))
                .andExpect(jsonPath("$.serialNumber").value("HAF-410"))
                .andExpect(jsonPath("$.status").value("FLIGHT_READY"));
    }

    // 2. Μη έγκυρα δεδομένα -> 400 Bad Request (Validation Error)
    @Test
    @WithMockUser(roles = "FLEET_ENGINEER")
    void shouldReturn400WhenRequestIsInvalid() throws Exception {
        FleetInductionRequest invalidRequest = new FleetInductionRequest(
                "   ", null, -5.0, LocalDate.now().plusDays(10), null
        );

        mockMvc.perform(post("/api/fleet")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.details.serialNumber").exists())
                .andExpect(jsonPath("$.details.modelId").exists())
                .andExpect(jsonPath("$.details.totalFlightHours").exists())
                .andExpect(jsonPath("$.details.inductionDate").exists());
    }

    // 3. Χωρίς τον ρόλο FLEET_ENGINEER -> 403 Forbidden
    @Test
    @WithMockUser(roles = "VIEWER")
    void shouldReturn403WhenUserIsNotFleetEngineer() throws Exception {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-410", 1L, 0.0, LocalDate.of(2026, 12, 20), null
        );

        mockMvc.perform(post("/api/fleet")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    // 4. Διπλό serial number -> 409 Conflict
    @Test
    @WithMockUser(roles = "FLEET_ENGINEER")
    void shouldReturn409WhenSerialNumberAlreadyExists() throws Exception {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-410", 1L, 0.0, LocalDate.of(2026, 12, 20), null
        );

        when(fleetService.inductAircraft(any(FleetInductionRequest.class)))
                .thenThrow(new DuplicateResourceException(
                        "DUPLICATE_SERIAL_NUMBER",
                        "Aircraft with serial number 'HAF-410' already exists."
                ));

        mockMvc.perform(post("/api/fleet")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("DUPLICATE_SERIAL_NUMBER"));
    }

    // 5. Ανύπαρκτο modelId -> 404 Not Found
    @Test
    @WithMockUser(roles = "FLEET_ENGINEER")
    void shouldReturn404WhenModelNotFound() throws Exception {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-411", 999L, 0.0, LocalDate.of(2026, 12, 20), null
        );

        when(fleetService.inductAircraft(any(FleetInductionRequest.class)))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Model not found"));

        mockMvc.perform(post("/api/fleet")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("REQUEST_ERROR"));
    }
}