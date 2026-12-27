package com.uniwa.aircraft.demo.budget.service;

import com.uniwa.aircraft.demo.budget.dto.BudgetLogResponse;
import com.uniwa.aircraft.demo.budget.dto.BudgetOverviewResponse;
import com.uniwa.aircraft.demo.budget.dto.BudgetResponse;
import com.uniwa.aircraft.demo.budget.dto.CreateBudgetRequest;
import com.uniwa.aircraft.demo.budget.entity.Budget;
import com.uniwa.aircraft.demo.budget.entity.BudgetActionType;
import com.uniwa.aircraft.demo.budget.entity.BudgetLog;
import com.uniwa.aircraft.demo.budget.repository.BudgetLogRepository;
import com.uniwa.aircraft.demo.budget.repository.BudgetRepository;
import com.uniwa.aircraft.demo.common.exception.BusinessRuleException;
import com.uniwa.aircraft.demo.common.exception.DuplicateResourceException;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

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

    @Transactional(readOnly = true)
    public List<BudgetOverviewResponse> getAllBudgets() {
        return budgetRepository.findAllByOrderByFiscalYearDesc()
                .stream()
                .map(this::toOverviewResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BudgetOverviewResponse getBudgetByFiscalYear(Integer fiscalYear) {
        Budget budget = budgetRepository.findByFiscalYear(fiscalYear)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Δεν βρέθηκε προϋπολογισμός για το οικονομικό έτος " + fiscalYear + "."
                ));
        return toOverviewResponse(budget);
    }

    /**
     * Δεσμεύει το ποσό μιας σύμβασης από τον προϋπολογισμό του έτους (Business Rule #1).
     * Πρέπει να καλείται μέσα στη συναλλαγή που αποθηκεύει τη σύμβαση, ώστε σε αποτυχία
     * να ακυρώνεται και η σύμβαση.
     */
    @Transactional
    public Budget reserveForContract(Integer fiscalYear, BigDecimal amount, Long contractId,
                                     String notes, Long createdByUserId) {
        Budget budget = budgetRepository.findByFiscalYearForUpdate(fiscalYear)
                .orElseThrow(() -> new BusinessRuleException(
                        "BUDGET_NOT_FOUND",
                        "Δεν υπάρχει καταχωρημένος προϋπολογισμός για το οικονομικό έτος " + fiscalYear + "."
                ));

        BigDecimal normalizedAmount = amount.setScale(2, RoundingMode.HALF_UP);
        BigDecimal availableBalance = calculateAvailableBalance(budget, budgetLogRepository.findByBudgetId(budget.getId()));

        if (normalizedAmount.compareTo(availableBalance) > 0) {
            throw new BusinessRuleException(
                    "INSUFFICIENT_BUDGET",
                    "Το κόστος της σύμβασης (" + normalizedAmount.toPlainString() + " €) υπερβαίνει το διαθέσιμο υπόλοιπο ("
                            + availableBalance.toPlainString() + " €) του προϋπολογισμού " + fiscalYear + "."
            );
        }

        BudgetLog auditLog = new BudgetLog();
        auditLog.setBudget(budget);
        auditLog.setActionType(BudgetActionType.CONTRACT_RESERVED);
        auditLog.setAmountDelta(normalizedAmount.negate());
        auditLog.setOldAmount(availableBalance);
        auditLog.setNewAmount(availableBalance.subtract(normalizedAmount));
        auditLog.setReferenceId(contractId);
        auditLog.setNotes(notes);
        auditLog.setCreatedByUserId(createdByUserId);
        budgetLogRepository.save(auditLog);

        return budget;
    }

    // Διαθέσιμο = αρχικό ποσό + μεταβολές μετά τη δημιουργία (δεσμεύσεις αρνητικές, επιστροφές θετικές)
    private BigDecimal calculateAvailableBalance(Budget budget, List<BudgetLog> logs) {
        BigDecimal adjustmentsDelta = logs.stream()
                .filter(log -> log.getActionType() != BudgetActionType.BUDGET_CREATED)
                .map(BudgetLog::getAmountDelta)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return budget.getInitialAmount().add(adjustmentsDelta).setScale(2, RoundingMode.HALF_UP);
    }

    private BudgetOverviewResponse toOverviewResponse(Budget budget) {
        List<BudgetLog> logs = budgetLogRepository.findByBudgetIdOrderByCreatedAtDesc(budget.getId());

        BigDecimal initialAmount = budget.getInitialAmount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal availableBalance = calculateAvailableBalance(budget, logs);
        BigDecimal reservedAmount = initialAmount.subtract(availableBalance)
                .max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        List<BudgetLogResponse> logResponses = logs.stream()
                .map(log -> new BudgetLogResponse(
                        log.getId(),
                        log.getActionType(),
                        log.getAmountDelta(),
                        log.getOldAmount(),
                        log.getNewAmount(),
                        log.getReferenceId(),
                        log.getNotes(),
                        log.getCreatedByUserId(),
                        log.getCreatedAt()
                ))
                .toList();

        return new BudgetOverviewResponse(
                budget.getId(),
                budget.getFiscalYear(),
                initialAmount,
                reservedAmount,
                availableBalance,
                budget.getApprovalDate(),
                budget.getCreatedAt(),
                budget.getUpdatedAt(),
                logResponses
        );
    }

    private String buildAuditNotes(CreateBudgetRequest request) {
        if (request.notes() != null && !request.notes().isBlank()) {
            return request.notes().trim();
        }
        return "Καταχώρηση αρχικού προϋπολογισμού έτους " + request.fiscalYear();
    }
}