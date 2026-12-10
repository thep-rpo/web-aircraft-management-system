package com.uniwa.aircraft.demo.budget.service;

import com.uniwa.aircraft.demo.budget.dto.BudgetResponse;
import com.uniwa.aircraft.demo.budget.dto.CreateBudgetRequest;
import com.uniwa.aircraft.demo.budget.entity.Budget;
import com.uniwa.aircraft.demo.budget.entity.BudgetActionType;
import com.uniwa.aircraft.demo.budget.entity.BudgetLog;
import com.uniwa.aircraft.demo.budget.repository.BudgetLogRepository;
import com.uniwa.aircraft.demo.budget.repository.BudgetRepository;
import com.uniwa.aircraft.demo.common.exception.DuplicateResourceException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final BudgetLogRepository budgetLogRepository;

    public BudgetService(BudgetRepository budgetRepository, BudgetLogRepository budgetLogRepository) {
        this.budgetRepository = budgetRepository;
        this.budgetLogRepository = budgetLogRepository;
    }

    @Transactional
    public BudgetResponse createBudget(CreateBudgetRequest request, Long createdByUserId) {
        if (budgetRepository.existsByFiscalYear(request.fiscalYear())) {
            throw new DuplicateResourceException(
                    "BUDGET_ALREADY_EXISTS",
                    "Υπάρχει ήδη καταχωρημένος προϋπολογισμός για το έτος " + request.fiscalYear() + "."
            );
        }

        BigDecimal normalizedAmount = request.initialAmount().setScale(2, RoundingMode.HALF_UP);

        Budget budget = new Budget();
        budget.setFiscalYear(request.fiscalYear());
        budget.setInitialAmount(normalizedAmount);
        budget.setApprovalDate(request.approvalDate());

        Budget savedBudget = budgetRepository.save(budget);

        BudgetLog auditLog = new BudgetLog();
        auditLog.setBudget(savedBudget);
        auditLog.setActionType(BudgetActionType.BUDGET_CREATED);
        auditLog.setAmountDelta(normalizedAmount);
        auditLog.setOldAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        auditLog.setNewAmount(normalizedAmount);
        auditLog.setNotes(buildAuditNotes(request));
        auditLog.setCreatedByUserId(createdByUserId);

        budgetLogRepository.save(auditLog);

        return new BudgetResponse(
                savedBudget.getId(),
                savedBudget.getFiscalYear(),
                savedBudget.getInitialAmount(),
                savedBudget.getApprovalDate(),
                savedBudget.getCreatedAt()
        );
    }

    private String buildAuditNotes(CreateBudgetRequest request) {
        if (request.notes() != null && !request.notes().isBlank()) {
            return request.notes().trim();
        }
        return "Καταχώρηση αρχικού προϋπολογισμού έτους " + request.fiscalYear();
    }
}