
package com.uniwa.aircraft.demo.model.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

// Holds the data sent by the frontend when creating or updating an aircraft model.
// Validates the input before it is processed by the service.
public record AircraftModelRequest(

        // Model name is required and cannot exceed 100 characters.
        @NotBlank(message = "Model name is required")
        @Size(max = 100, message = "Model name must be at most 100 characters")
        String name,

        // Manufacturer is required and cannot exceed 100 characters.
        @NotBlank(message = "Manufacturer is required")
        @Size(max = 100, message = "Manufacturer must be at most 100 characters")
        String manufacturer,

        // Unit cost is required and must be within the specified price range.
        @NotNull(message = "Unit cost is required")
        @DecimalMin(value = "1000.00", message = "Unit cost must be at least 1,000 €")
        @DecimalMax(value = "5000000000.00", message = "Unit cost must not exceed 5,000,000,000 €")
        BigDecimal unitCost,

        // Aircraft type is optional and cannot exceed 50 characters.
        @Size(max = 50, message = "Aircraft type must be at most 50 characters")
        String aircraftType,

        // Aircraft manufacturing year must be between 1950 and 2035.
        @Min(value = 1950, message = "Year must be 1950 or later")
        @Max(value = 2026, message = "Year must be 2026 or earlier")
        Integer year,

        // Maximum aircraft speed must be between 100 and 6,000 km/h.
        @Min(value = 100, message = "Max speed must be at least 100 km/h")
        @Max(value = 6000, message = "Max speed must not exceed 6,000 km/h")
        Integer maxSpeed,

        // Crew capacity must be between 1 and 10 people.
        @Min(value = 1, message = "Crew capacity must be at least 1")
        @Max(value = 10, message = "Crew capacity must not exceed 10")
        Integer crewCapacity,

        // Aircraft range must be between 100 and 25,000 km.
        @Min(value = 100, message = "Range must be at least 100 km")
        @Max(value = 25000, message = "Range must not exceed 25,000 km")
        Integer rangeKm,

        // Armament description cannot exceed 1,000 characters.
        @Size(max = 1000, message = "Armament description must be at most 1,000 characters")
        String armament,

        // Optional field; defaults to true in the service if omitted.
        Boolean active
) {}
