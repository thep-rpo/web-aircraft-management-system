package com.uniwa.aircraft.demo.fleet.dto;

import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record FleetAircraftResponse(
        Long id,
        String serialNumber,
        Long modelId,
        String modelName,
        String manufacturer,
        AircraftStatus status,
        Double totalFlightHours,
        LocalDate inductionDate,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static FleetAircraftResponse fromEntity(AircraftFleet fleet) {
        return new FleetAircraftResponse(
                fleet.getId(),
                fleet.getSerialNumber(),
                fleet.getModel().getId(),
                fleet.getModel().getName(),
                fleet.getModel().getManufacturer(),
                fleet.getStatus(),
                fleet.getTotalFlightHours(),
                fleet.getInductionDate(),
                fleet.getNotes(),
                fleet.getCreatedAt(),
                fleet.getUpdatedAt()
        );
    }
}