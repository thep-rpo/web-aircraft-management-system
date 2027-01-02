package com.uniwa.aircraft.demo.fleet.dto;

import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

// Holds the JSON data returned by the API for a fleet aircraft
public record FleetAircraftResponse(
        Long id,
        String serialNumber,
        Long modelId,
        String modelName,
        String manufacturer,
        AircraftStatus status,
        BigDecimal totalFlightHours,
        LocalDate inductionDate,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    // Converts a database entity into a safe API response object
    public static FleetAircraftResponse fromEntity(AircraftFleet fleet) {
        return new FleetAircraftResponse(
                fleet.getId(),
                fleet.getSerialNumber(),
                fleet.getModel().getId(),
                fleet.getModel().getName(),
                fleet.getModel().getManufacturer(),
                fleet.getStatus(),
                // Temporary conversion while AircraftFleet.totalFlightHours is Double (T-210 review asks for BigDecimal)
                fleet.getTotalFlightHours() == null
                        ? BigDecimal.ZERO
                        : BigDecimal.valueOf(fleet.getTotalFlightHours()),
                fleet.getInductionDate(),
                fleet.getNotes(),
                fleet.getCreatedAt(),
                fleet.getUpdatedAt()
        );
    }
}
