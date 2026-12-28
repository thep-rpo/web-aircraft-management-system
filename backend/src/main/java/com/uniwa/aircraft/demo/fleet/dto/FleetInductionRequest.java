package com.uniwa.aircraft.demo.fleet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record FleetInductionRequest(
        @NotBlank(message = "Serial number is required")
        @Size(max = 50, message = "Serial number must not exceed 50 characters")
        String serialNumber,

        @NotNull(message = "Aircraft model ID is required")
        Long modelId,

        @NotNull(message = "Total flight hours are required")
        @PositiveOrZero(message = "Total flight hours must be zero or positive")
        Double totalFlightHours,

        @NotNull(message = "Induction date is required")
        @PastOrPresent(message = "Induction date cannot be in the future")
        LocalDate inductionDate,

        @Size(max = 1000, message = "Notes must not exceed 1000 characters")
        String notes
) {}