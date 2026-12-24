package com.uniwa.aircraft.demo.contract.dto;

import com.uniwa.aircraft.demo.contract.entity.Contract;
import com.uniwa.aircraft.demo.contract.entity.ContractStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record ContractResponse(
        Long id,
        String contractCode,
        Long modelId,
        String modelName,
        String manufacturer,
        Integer quantity,
        Integer deliveredQuantity,
        BigDecimal unitCost,
        BigDecimal totalCost,
        LocalDate deliveryDeadline,
        ContractStatus status,
        Integer budgetFiscalYear,
        LocalDateTime createdAt
) {
    public static ContractResponse fromEntity(Contract contract) {
        return new ContractResponse(
                contract.getId(),
                contract.getContractCode(),
                contract.getModel().getId(),
                contract.getModel().getName(),
                contract.getModel().getManufacturer(),
                contract.getQuantity(),
                contract.getDeliveredQuantity(),
                contract.getUnitCost(),
                contract.getTotalCost(),
                contract.getDeliveryDeadline(),
                contract.getStatus(),
                contract.getBudget() != null ? contract.getBudget().getFiscalYear() : null,
                contract.getCreatedAt()
        );
    }
}
