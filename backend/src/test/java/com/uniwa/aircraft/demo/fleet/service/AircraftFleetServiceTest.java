package com.uniwa.aircraft.demo.fleet.service;

import com.uniwa.aircraft.demo.common.exception.DuplicateResourceException;
import com.uniwa.aircraft.demo.fleet.dto.FleetAircraftResponse;
import com.uniwa.aircraft.demo.fleet.dto.FleetInductionRequest;
import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.fleet.repository.AircraftFleetRepository;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import com.uniwa.aircraft.demo.model.repository.AircraftModelRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AircraftFleetServiceTest {

    @Mock
    private AircraftFleetRepository fleetRepository;

    @Mock
    private AircraftModelRepository modelRepository;

    @InjectMocks
    private AircraftFleetService fleetService;

    private AircraftModel rafale;

    @BeforeEach
    void setUp() {
        rafale = new AircraftModel();
        rafale.setId(1L);
        rafale.setName("Rafale F3R");
        rafale.setManufacturer("Dassault Aviation");
    }

    // TEST 1: Επιτυχής ένταξη νέου αεροσκάφους στον στόλο
    @Test
    void shouldInductAircraftSuccessfully() {
        FleetInductionRequest request = new FleetInductionRequest(
                "  HAF-410  ",
                1L,
                0.0,
                LocalDate.of(2026, 12, 20),
                "Brand new delivery"
        );

        when(fleetRepository.existsBySerialNumberIgnoreCase("HAF-410")).thenReturn(false);
        when(modelRepository.findById(1L)).thenReturn(Optional.of(rafale));
        when(fleetRepository.save(any(AircraftFleet.class))).thenAnswer(invocation -> {
            AircraftFleet saved = invocation.getArgument(0);
            saved.setId(100L);
            return saved;
        });

        FleetAircraftResponse response = fleetService.inductAircraft(request);

        assertThat(response.id()).isEqualTo(100L);
        assertThat(response.serialNumber()).isEqualTo("HAF-410");
        assertThat(response.modelId()).isEqualTo(1L);
        assertThat(response.modelName()).isEqualTo("Rafale F3R");
        assertThat(response.status()).isEqualTo(AircraftStatus.FLIGHT_READY);
        assertThat(response.totalFlightHours()).isEqualTo(0.0);
        assertThat(response.notes()).isEqualTo("Brand new delivery");
        verify(fleetRepository).save(any(AircraftFleet.class));
    }

    // TEST 2: Διπλό serial number -> πετάει DuplicateResourceException (409 Conflict)
    @Test
    void shouldThrowDuplicateResourceExceptionWhenSerialNumberAlreadyExists() {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-410", 1L, 5.0, LocalDate.of(2026, 12, 20), null
        );

        when(fleetRepository.existsBySerialNumberIgnoreCase("HAF-410")).thenReturn(true);

        assertThatThrownBy(() -> fleetService.inductAircraft(request))
                .isInstanceOf(DuplicateResourceException.class)
                .satisfies(ex -> assertThat(((DuplicateResourceException) ex).getErrorCode())
                        .isEqualTo("DUPLICATE_SERIAL_NUMBER"));

        verify(modelRepository, never()).findById(any());
        verify(fleetRepository, never()).save(any());
    }

    // TEST 3: Ανύπαρκτο modelId -> πετάει ResponseStatusException (404 Not Found)
    @Test
    void shouldThrowNotFoundWhenModelDoesNotExist() {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-411", 999L, 0.0, LocalDate.of(2026, 12, 20), null
        );

        when(fleetRepository.existsBySerialNumberIgnoreCase("HAF-411")).thenReturn(false);
        when(modelRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> fleetService.inductAircraft(request))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.NOT_FOUND));

        verify(fleetRepository, never()).save(any());
    }

    // TEST 4: Edge case - trim στα notes όταν έχουν περιττά κενά
    @Test
    void shouldTrimNotesWhenProvidedWithWhitespace() {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-412", 1L, 12.5, LocalDate.of(2026, 12, 20), "   Inspected and ready   "
        );

        when(fleetRepository.existsBySerialNumberIgnoreCase("HAF-412")).thenReturn(false);
        when(modelRepository.findById(1L)).thenReturn(Optional.of(rafale));
        when(fleetRepository.save(any(AircraftFleet.class))).thenAnswer(invocation -> {
            AircraftFleet saved = invocation.getArgument(0);
            saved.setId(101L);
            return saved;
        });

        FleetAircraftResponse response = fleetService.inductAircraft(request);

        assertThat(response.notes()).isEqualTo("Inspected and ready");
        verify(fleetRepository).save(any(AircraftFleet.class));
    }

    // TEST 5: Edge case - null notes παραμένουν null
    @Test
    void shouldKeepNotesNullWhenNotProvided() {
        FleetInductionRequest request = new FleetInductionRequest(
                "HAF-413", 1L, 0.0, LocalDate.of(2026, 12, 20), null
        );

        when(fleetRepository.existsBySerialNumberIgnoreCase("HAF-413")).thenReturn(false);
        when(modelRepository.findById(1L)).thenReturn(Optional.of(rafale));
        when(fleetRepository.save(any(AircraftFleet.class))).thenAnswer(invocation -> {
            AircraftFleet saved = invocation.getArgument(0);
            saved.setId(102L);
            return saved;
        });

        FleetAircraftResponse response = fleetService.inductAircraft(request);

        assertThat(response.notes()).isNull();
        verify(fleetRepository).save(any(AircraftFleet.class));
    }
}