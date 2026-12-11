package com.uniwa.aircraft.demo.budget.service;

import com.uniwa.aircraft.demo.budget.dto.BudgetOverviewResponse;
import com.uniwa.aircraft.demo.budget.dto.BudgetResponse;
import com.uniwa.aircraft.demo.budget.dto.CreateBudgetRequest;
import com.uniwa.aircraft.demo.budget.entity.Budget;
import com.uniwa.aircraft.demo.budget.entity.BudgetActionType;
import com.uniwa.aircraft.demo.budget.entity.BudgetLog;
import com.uniwa.aircraft.demo.budget.repository.BudgetLogRepository;
import com.uniwa.aircraft.demo.budget.repository.BudgetRepository;
import com.uniwa.aircraft.demo.common.exception.DuplicateResourceException;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BudgetServiceTest {

    @Mock
    private BudgetRepository budgetRepository;

    @Mock
    private BudgetLogRepository budgetLogRepository;

    @InjectMocks
    private BudgetService budgetService;

    @Test
    void createBudget_savesBudgetAndWritesAuditLog() {
        CreateBudgetRequest request = new CreateBudgetRequest(
                2026,
                new BigDecimal("1500000.5"),
                LocalDate.of(2026, 1, 15),
                "Αρχικός προϋπολογισμός"
        );

        when(budgetRepository.existsByFiscalYear(2026)).thenReturn(false);
        when(budgetRepository.save(any(Budget.class))).thenAnswer(invocation -> {
            Budget b = invocation.getArgument(0);
            b.setId(1L);
            b.setCreatedAt(LocalDateTime.now());
            return b;
        });

        BudgetResponse response = budgetService.createBudget(request, 42L);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.fiscalYear()).isEqualTo(2026);
        assertThat(response.initialAmount()).isEqualByComparingTo("1500000.50");

        ArgumentCaptor<BudgetLog> logCaptor = ArgumentCaptor.forClass(BudgetLog.class);
        verify(budgetLogRepository).save(logCaptor.capture());

        BudgetLog savedLog = logCaptor.getValue();
        assertThat(savedLog.getActionType()).isEqualTo(BudgetActionType.BUDGET_CREATED);
        assertThat(savedLog.getAmountDelta()).isEqualByComparingTo("1500000.50");
        assertThat(savedLog.getOldAmount()).isEqualByComparingTo("0.00");
        assertThat(savedLog.getNewAmount()).isEqualByComparingTo("1500000.50");
        assertThat(savedLog.getCreatedByUserId()).isEqualTo(42L);
        assertThat(savedLog.getNotes()).isEqualTo("Αρχικός προϋπολογισμός");
    }

    @Test
    void createBudget_throwsWhenFiscalYearAlreadyExists() {
        CreateBudgetRequest request = new CreateBudgetRequest(
                2026,
                new BigDecimal("1000000.00"),
                null,
                null
        );

        when(budgetRepository.existsByFiscalYear(2026)).thenReturn(true);

        assertThatThrownBy(() -> budgetService.createBudget(request, 42L))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("2026");

        verify(budgetRepository, never()).save(any());
        verify(budgetLogRepository, never()).save(any());
    }

    // --- Νέα Unit Tests για το T-111 ---

    @Test
    void getAllBudgets_calculatesReservedAndAvailableBalanceCorrectly() {
        Budget budget2026 = new Budget();
        budget2026.setId(1L);
        budget2026.setFiscalYear(2026);
        budget2026.setInitialAmount(new BigDecimal("5000000.00"));
        budget2026.setApprovalDate(LocalDate.of(2026, 1, 15));

        BudgetLog createdLog = new BudgetLog();
        createdLog.setId(10L);
        createdLog.setBudget(budget2026);
        createdLog.setActionType(BudgetActionType.BUDGET_CREATED);
        createdLog.setAmountDelta(new BigDecimal("5000000.00"));
        createdLog.setOldAmount(BigDecimal.ZERO);
        createdLog.setNewAmount(new BigDecimal("5000000.00"));
        createdLog.setNotes("Αρχικός προϋπολογισμός 2026");

        BudgetLog reservedLog = new BudgetLog();
        reservedLog.setId(11L);
        reservedLog.setBudget(budget2026);
        reservedLog.setActionType(BudgetActionType.CONTRACT_RESERVED);
        reservedLog.setAmountDelta(new BigDecimal("-1200000.00"));
        reservedLog.setOldAmount(new BigDecimal("5000000.00"));
        reservedLog.setNewAmount(new BigDecimal("3800000.00"));
        reservedLog.setNotes("Δέσμευση σύμβασης #101");

        when(budgetRepository.findAllByOrderByFiscalYearDesc()).thenReturn(List.of(budget2026));
        when(budgetLogRepository.findByBudgetIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(reservedLog, createdLog));

        List<BudgetOverviewResponse> result = budgetService.getAllBudgets();

        assertThat(result).hasSize(1);
        BudgetOverviewResponse overview = result.get(0);
        assertThat(overview.fiscalYear()).isEqualTo(2026);
        assertThat(overview.initialAmount()).isEqualByComparingTo("5000000.00");
        assertThat(overview.reservedAmount()).isEqualByComparingTo("1200000.00");
        assertThat(overview.availableBalance()).isEqualByComparingTo("3800000.00");
        assertThat(overview.logs()).hasSize(2);
    }

    @Test
    void getBudgetByFiscalYear_whenMissing_throwsEntityNotFoundException() {
        when(budgetRepository.findByFiscalYear(2030)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> budgetService.getBudgetByFiscalYear(2030))
                .isInstanceOf(EntityNotFoundException.class)
                .hasMessageContaining("2030");
    }
}