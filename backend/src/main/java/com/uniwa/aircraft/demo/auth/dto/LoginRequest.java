package com.uniwa.aircraft.demo.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Το username είναι υποχρεωτικό") String username,
        @NotBlank(message = "Ο κωδικός πρόσβασης είναι υποχρεωτικός") String password
) {}