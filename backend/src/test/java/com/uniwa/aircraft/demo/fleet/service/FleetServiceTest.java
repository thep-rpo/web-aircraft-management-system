package com.uniwa.aircraft.demo.fleet.service;

import com.uniwa.aircraft.demo.fleet.dto.FleetAircraftResponse;
import com.uniwa.aircraft.demo.fleet.dto.UpdateAircraftStatusRequest;
import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.fleet.repository.AircraftFleetRepository;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

// Unit tests for FleetService business logic using mocked repository dependencies (T-213)
@ExtendWith(MockitoExtension.class)
class FleetServiceTest {

    @Mock
    private AircraftFleetRepository aircraftFleetRepository;

    private FleetService fleetService;

    @BeforeEach
    void setUp() {
        fleetService = new FleetService(aircraftFleetRepository);
    }

    // Verifies that whitespace-only serial number filters are normalized to null and entities map correctly to DTOs
    @Test
    void getFleet_normalizesBlankSerialNumberAndMapsToResponse() {
        AircraftFleet aircraft = buildAircraft(1L, "HAF-401", AircraftStatus.FLIGHT_READY, 12.5, "Ready for duty");
        when(aircraftFleetRepository.searchFleet(AircraftStatus.FLIGHT_READY, 2L, null))
                .thenReturn(List.of(aircraft));

        List<FleetAircraftResponse> results = fleetService.getFleet(AircraftStatus.FLIGHT_READY, 2L, "   ");

        assertEquals(1, results.size());
        FleetAircraftResponse dto = results.get(0);
        assertEquals("HAF-401", dto.serialNumber());
        assertEquals(AircraftStatus.FLIGHT_READY, dto.status());
        assertEquals(0, dto.totalFlightHours().compareTo(new BigDecimal("12.5")));
        assertEquals("Rafale F3R", dto.modelName());
        verify(aircraftFleetRepository).searchFleet(AircraftStatus.FLIGHT_READY, 2L, null);
    }

    // Verifies that looking up an existing serial number (with surrounding whitespace) returns its DTO
    @Test
    void getAircraftBySerialNumber_whenFound_returnsDto() {
        AircraftFleet aircraft = buildAircraft(1L, "HAF-402", AircraftStatus.PRE_FLIGHT, 0.0, null);
        when(aircraftFleetRepository.findBySerialNumberIgnoreCase("HAF-402"))
                .thenReturn(Optional.of(aircraft));

        FleetAircraftResponse result = fleetService.getAircraftBySerialNumber("  HAF-402  ");

        assertEquals("HAF-402", result.serialNumber());
        assertEquals(AircraftStatus.PRE_FLIGHT, result.status());
    }

    // Verifies that requesting a non-existent serial number throws a 404 Not Found exception
    @Test
    void getAircraftBySerialNumber_whenMissing_throwsNotFound() {
        when(aircraftFleetRepository.findBySerialNumberIgnoreCase("HAF-999"))
                .thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> fleetService.getAircraftBySerialNumber("HAF-999")
        );

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    // Verifies that a valid status transition updates the aircraft status, trims notes, and persists the change
    @Test
    void updateStatus_validTransition_updatesStatusAndTrimsNotes() {
        AircraftFleet aircraft = buildAircraft(1L, "HAF-401", AircraftStatus.FLIGHT_READY, 50.0, "Old note");
        when(aircraftFleetRepository.findBySerialNumberIgnoreCase("HAF-401"))
                .thenReturn(Optional.of(aircraft));
        when(aircraftFleetRepository.save(aircraft)).thenReturn(aircraft);

        UpdateAircraftStatusRequest request = new UpdateAircraftStatusRequest(
                AircraftStatus.INSPECTION,
                "  Scheduled check  "
        );

        FleetAircraftResponse response = fleetService.updateStatus("HAF-401", request);

        assertEquals(AircraftStatus.INSPECTION, response.status());
        assertEquals("Scheduled check", response.notes());
        verify(aircraftFleetRepository).save(aircraft);
    }

    // Verifies that omitting notes (null) during a status update preserves the aircraft's existing notes
    @Test
    void updateStatus_whenNotesNull_keepsExistingNotes() {
        AircraftFleet aircraft = buildAircraft(1L, "HAF-401", AircraftStatus.FLIGHT_READY, 50.0, "Existing note");
        when(aircraftFleetRepository.findBySerialNumberIgnoreCase("HAF-401"))
                .thenReturn(Optional.of(aircraft));
        when(aircraftFleetRepository.save(aircraft)).thenReturn(aircraft);

        FleetAircraftResponse response = fleetService.updateStatus(
                "HAF-401",
                new UpdateAircraftStatusRequest(AircraftStatus.POST_FLIGHT, null)
        );

        assertEquals(AircraftStatus.POST_FLIGHT, response.status());
        assertEquals("Existing note", response.notes());
    }

    // Verifies that manually changing the status of an aircraft currently ON_MISSION throws 409 Conflict without saving
    @Test
    void updateStatus_whenCurrentlyOnMission_throwsConflict() {
        AircraftFleet aircraft = buildAircraft(1L, "HAF-403", AircraftStatus.ON_MISSION, 100.0, null);
        when(aircraftFleetRepository.findBySerialNumberIgnoreCase("HAF-403"))
                .thenReturn(Optional.of(aircraft));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> fleetService.updateStatus(
                        "HAF-403",
                        new UpdateAircraftStatusRequest(AircraftStatus.FLIGHT_READY, null)
                )
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(aircraftFleetRepository, never()).save(any());
    }

    // Verifies that manually setting an aircraft's status to ON_MISSION throws 400 Bad Request without saving
    @Test
    void updateStatus_whenTargetIsOnMission_throwsBadRequest() {
        AircraftFleet aircraft = buildAircraft(1L, "HAF-401", AircraftStatus.FLIGHT_READY, 50.0, null);
        when(aircraftFleetRepository.findBySerialNumberIgnoreCase("HAF-401"))
                .thenReturn(Optional.of(aircraft));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> fleetService.updateStatus(
                        "HAF-401",
                        new UpdateAircraftStatusRequest(AircraftStatus.ON_MISSION, null)
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(aircraftFleetRepository, never()).save(any());
    }

    private AircraftFleet buildAircraft(Long id, String serial, AircraftStatus status, Double hours, String notes) {
        AircraftModel model = mock(AircraftModel.class);
        lenient().when(model.getId()).thenReturn(2L);
        lenient().when(model.getName()).thenReturn("Rafale F3R");
        lenient().when(model.getManufacturer()).thenReturn("Dassault Aviation");

        AircraftFleet fleet = new AircraftFleet();
        fleet.setId(id);
        fleet.setSerialNumber(serial);
        fleet.setModel(model);
        fleet.setStatus(status);
        fleet.setTotalFlightHours(hours);
        fleet.setInductionDate(LocalDate.of(2026, 1, 15));
        fleet.setNotes(notes);
        return fleet;
    }

}