package com.uniwa.aircraft.demo.fleet.controller;

import com.uniwa.aircraft.demo.fleet.dto.FleetAircraftResponse;
import com.uniwa.aircraft.demo.fleet.dto.FleetInductionRequest;
import com.uniwa.aircraft.demo.fleet.service.AircraftFleetService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/fleet")
public class AircraftFleetController {

    private final AircraftFleetService fleetService;

    public AircraftFleetController(AircraftFleetService fleetService) {
        this.fleetService = fleetService;
    }

    @PostMapping
    @PreAuthorize("hasRole('FLEET_ENGINEER')")
    public ResponseEntity<FleetAircraftResponse> inductAircraft(
            @Valid @RequestBody FleetInductionRequest request) {
        FleetAircraftResponse response = fleetService.inductAircraft(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}