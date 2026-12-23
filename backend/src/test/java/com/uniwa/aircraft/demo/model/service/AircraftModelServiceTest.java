package com.uniwa.aircraft.demo.model.service;

import com.uniwa.aircraft.demo.model.dto.AircraftModelRequest;
import com.uniwa.aircraft.demo.model.dto.AircraftModelResponse;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import com.uniwa.aircraft.demo.model.repository.AircraftModelRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AircraftModelServiceTest {

    @Mock
    private AircraftModelRepository repository;

    @InjectMocks
    private AircraftModelService service;

    private AircraftModel rafale;
    private AircraftModelRequest validRequest;

    @BeforeEach
    void setUp() {
        rafale = new AircraftModel();
        rafale.setId(1L);
        rafale.setName("Rafale F3R");
        rafale.setManufacturer("Dassault Aviation");
        rafale.setUnitCost(new BigDecimal("115000000.00"));
        rafale.setAircraftType("Multirole");
        rafale.setActive(true);

        validRequest = new AircraftModelRequest(
                "Rafale F3R",
                "Dassault Aviation",
                new BigDecimal("115000000.00"),
                "Multirole",
                2018,
                1912,
                1,
                3700,
                "Meteor, MICA",
                true
        );
    }

    @Test
    void createModel_success() {
        when(repository.existsByNameIgnoreCaseAndManufacturerIgnoreCase("Rafale F3R", "Dassault Aviation"))
                .thenReturn(false);
        when(repository.save(any(AircraftModel.class))).thenReturn(rafale);

        AircraftModelResponse result = service.createModel(validRequest);

        assertEquals(1L, result.id());
        assertEquals("Rafale F3R", result.name());
        verify(repository).save(any(AircraftModel.class));
    }

    @Test
    void createModel_duplicate_throwsConflict() {
        when(repository.existsByNameIgnoreCaseAndManufacturerIgnoreCase("Rafale F3R", "Dassault Aviation"))
                .thenReturn(true);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> service.createModel(validRequest)
        );
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(repository, never()).save(any());
    }

    @Test
    void getModelById_notFound_throwsNotFound() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> service.getModelById(99L)
        );
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    @Test
    void deleteModel_referencedByContract_throwsConflict() {
        when(repository.findById(1L)).thenReturn(Optional.of(rafale));
        doThrow(new DataIntegrityViolationException("FK violation")).when(repository).flush();

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteModel(1L)
        );
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }
}