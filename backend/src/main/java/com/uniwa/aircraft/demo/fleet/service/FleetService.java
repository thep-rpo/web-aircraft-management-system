package com.uniwa.aircraft.demo.fleet.service;

import com.uniwa.aircraft.demo.fleet.dto.FleetAircraftResponse;
import com.uniwa.aircraft.demo.fleet.dto.UpdateAircraftStatusRequest;
import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.fleet.repository.AircraftFleetRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

// Business logic for viewing fleet aircraft and updating their operational status (T-213)
@Service
public class FleetService {

    private final AircraftFleetRepository aircraftFleetRepository;

    public FleetService(AircraftFleetRepository aircraftFleetRepository) {
        this.aircraftFleetRepository = aircraftFleetRepository;
    }

    // Returns fleet aircraft matching optional filters (status, modelId, partial serialNumber)
    @Transactional(readOnly = true)
    public List<FleetAircraftResponse> getFleet(AircraftStatus status, Long modelId, String serialNumber) {
        String normalizedSerial = (serialNumber == null || serialNumber.isBlank())
                ? null
                : serialNumber.trim();

        return aircraftFleetRepository.searchFleet(status, modelId, normalizedSerial)
                .stream()
                .map(FleetAircraftResponse::fromEntity)
                .toList();
    }

    // Returns a single fleet aircraft by its unique serial number (case-insensitive)
    @Transactional(readOnly = true)
    public FleetAircraftResponse getAircraftBySerialNumber(String serialNumber) {
        AircraftFleet fleet = findBySerialOrThrow(serialNumber);
        return FleetAircraftResponse.fromEntity(fleet);
    }

    // Manually updates an aircraft's status (blocked if currently ON_MISSION or targeting ON_MISSION)
    @Transactional
    public FleetAircraftResponse updateStatus(String serialNumber, UpdateAircraftStatusRequest request) {
        AircraftFleet fleet = findBySerialOrThrow(serialNumber);

        // Guard: aircraft currently deployed on a mission cannot be changed manually
        if (fleet.getStatus() == AircraftStatus.ON_MISSION) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot manually change the status of an aircraft that is currently ON_MISSION."
            );
        }

        // Guard: ON_MISSION can only be set automatically by mission operations (UC-ΔΜ-1Α-2)
        if (request.status() == AircraftStatus.ON_MISSION) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot manually set aircraft status to ON_MISSION."
            );
        }

        fleet.setStatus(request.status());

        if (request.notes() != null) {
            String trimmedNotes = request.notes().trim();
            fleet.setNotes(trimmedNotes.isEmpty() ? null : trimmedNotes);
        }

        AircraftFleet saved = aircraftFleetRepository.save(fleet);
        return FleetAircraftResponse.fromEntity(saved);
    }

    private AircraftFleet findBySerialOrThrow(String serialNumber) {
        String normalized = (serialNumber == null) ? "" : serialNumber.trim();
        return aircraftFleetRepository.findBySerialNumberIgnoreCase(normalized)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aircraft with serial number '" + normalized + "' not found."
                ));
    }
}