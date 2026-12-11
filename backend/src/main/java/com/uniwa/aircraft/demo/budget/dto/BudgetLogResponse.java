package com.uniwa.aircraft.demo.budget.dto;

import com.uniwa.aircraft.demo.budget.entity.BudgetActionType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BudgetLogResponse(
        Long id,
        BudgetActionType actionType,
        BigDecimal amountDelta,
        BigDecimal oldAmount,
        BigDecimal newAmount,
        Long referenceId,
        String notes,
        Long createdByUserId,
        LocalDateTime createdAt
) {
}