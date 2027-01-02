package com.uniwa.aircraft.demo.fleet.dto;

import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// Request payload for PATCH /api/fleet/{serialNumber}/status
public record UpdateAircraftStatusRequest(
        @NotNull(message = "Status is required")
        AircraftStatus status,

        @Size(max = 1000, message = "Notes must be at most 1,000 characters")
        String notes
) {
}