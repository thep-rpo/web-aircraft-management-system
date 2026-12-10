package com.uniwa.aircraft.demo.budget.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record BudgetResponse(
        Long id,
        Integer fiscalYear,
        BigDecimal initialAmount,
        LocalDate approvalDate,
        LocalDateTime createdAt
) {
}