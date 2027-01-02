package com.uniwa.aircraft.demo.fleet.controller;

import com.uniwa.aircraft.demo.fleet.dto.FleetAircraftResponse;
import com.uniwa.aircraft.demo.fleet.dto.UpdateAircraftStatusRequest;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.fleet.service.FleetService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Handles HTTP requests related to fleet viewing and status updates (T-213)
@RestController
@RequestMapping("/api/fleet")
public class FleetController {

    private final FleetService fleetService;

    public FleetController(FleetService fleetService) {
        this.fleetService = fleetService;
    }

    // List/search fleet aircraft (supports ?status=..., ?modelId=..., ?serialNumber=...)
    @GetMapping
    @PreAuthorize("hasAnyRole('FLEET_ENGINEER', 'SQUADRON_COMMANDER')")
    public ResponseEntity<List<FleetAircraftResponse>> getFleet(
            @RequestParam(required = false) AircraftStatus status,
            @RequestParam(required = false) Long modelId,
            @RequestParam(required = false) String serialNumber
    ) {
        return ResponseEntity.ok(fleetService.getFleet(status, modelId, serialNumber));
    }

    // Retrieve a single fleet aircraft by its unique serial number
    @GetMapping("/{serialNumber}")
    @PreAuthorize("hasAnyRole('FLEET_ENGINEER', 'SQUADRON_COMMANDER')")
    public ResponseEntity<FleetAircraftResponse> getAircraftBySerialNumber(
            @PathVariable String serialNumber
    ) {
        return ResponseEntity.ok(fleetService.getAircraftBySerialNumber(serialNumber));
    }

    // Update an aircraft's operational status (restricted to Fleet Engineers)
    @PatchMapping("/{serialNumber}/status")
    @PreAuthorize("hasRole('FLEET_ENGINEER')")
    public ResponseEntity<FleetAircraftResponse> updateStatus(
            @PathVariable String serialNumber,
            @Valid @RequestBody UpdateAircraftStatusRequest request
    ) {
        return ResponseEntity.ok(fleetService.updateStatus(serialNumber, request));
    }
}