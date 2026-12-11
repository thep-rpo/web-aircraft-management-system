package com.uniwa.aircraft.demo.budget.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record BudgetOverviewResponse(
        Long id,
        Integer fiscalYear,
        BigDecimal initialAmount,
        BigDecimal reservedAmount,
        BigDecimal availableBalance,
        LocalDate approvalDate,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<BudgetLogResponse> logs
) {
}