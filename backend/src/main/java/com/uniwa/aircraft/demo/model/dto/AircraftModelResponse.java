package com.uniwa.aircraft.demo.model.dto;

import com.uniwa.aircraft.demo.model.entity.AircraftModel;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// Holds the JSON data returned by the API to the frontend
public record AircraftModelResponse(
        Long id,
        String name,
        String manufacturer,
        BigDecimal unitCost,
        String aircraftType,
        Integer year,
        Integer maxSpeed,
        Integer crewCapacity,
        Integer rangeKm,
        String armament,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    // Converts a database entity into a safe API response object
    public static AircraftModelResponse fromEntity(AircraftModel model) {
        return new AircraftModelResponse(
                model.getId(),
                model.getName(),
                model.getManufacturer(),
                model.getUnitCost(),
                model.getAircraftType(),
                model.getYear(),
                model.getMaxSpeed(),
                model.getCrewCapacity(),
                model.getRangeKm(),
                model.getArmament(),
                model.isActive(),
                model.getCreatedAt(),
                model.getUpdatedAt()
        );
    }
}