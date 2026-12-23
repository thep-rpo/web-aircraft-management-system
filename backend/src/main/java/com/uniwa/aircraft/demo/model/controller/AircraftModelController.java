package com.uniwa.aircraft.demo.model.controller;

import com.uniwa.aircraft.demo.model.dto.AircraftModelRequest;
import com.uniwa.aircraft.demo.model.dto.AircraftModelResponse;
import com.uniwa.aircraft.demo.model.service.AircraftModelService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Handles HTTP requests related to aircraft models.
@RestController
@RequestMapping("/api/models")
public class AircraftModelController {

    private final AircraftModelService service;

    // Injects the service that handles aircraft model operations.
    public AircraftModelController(AircraftModelService service) {
        this.service = service;
    }

    // Search/list aircraft models (supports ?search=..., ?aircraftType=..., ?activeOnly=true)
    @GetMapping
    public ResponseEntity<List<AircraftModelResponse>> getModels(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String aircraftType,
            @RequestParam(defaultValue = "false") boolean activeOnly
    ) {
        return ResponseEntity.ok(service.getModels(search, aircraftType, activeOnly));
    }

    @GetMapping("/{id}")
    // Retrieves a specific aircraft model using its ID.
    public ResponseEntity<AircraftModelResponse> getModelById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getModelById(id));
    }

    // Only Procurement Officers can add, edit, or delete catalog models
    @PostMapping
    @PreAuthorize("hasRole('PROCUREMENT_OFFICER')") // checks whether the user has the required role before allowing access to the method
    public ResponseEntity<AircraftModelResponse> createModel(@Valid @RequestBody AircraftModelRequest request) {
        AircraftModelResponse created = service.createModel(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('PROCUREMENT_OFFICER')")
    // Updates an existing aircraft model. Only Procurement Officers are allowed.
    public ResponseEntity<AircraftModelResponse> updateModel(
            @PathVariable Long id,
            @Valid @RequestBody AircraftModelRequest request
    ) {
        return ResponseEntity.ok(service.updateModel(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('PROCUREMENT_OFFICER')")
    // Deletes an aircraft model. Only Procurement Officers are allowed.
    public ResponseEntity<Void> deleteModel(@PathVariable Long id) {
        service.deleteModel(id);
        return ResponseEntity.noContent().build();
    }
}