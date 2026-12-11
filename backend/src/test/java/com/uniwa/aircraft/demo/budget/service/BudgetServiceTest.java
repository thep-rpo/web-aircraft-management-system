package com.uniwa.aircraft.demo.budget.service;

import com.uniwa.aircraft.demo.budget.dto.BudgetResponse;
import com.uniwa.aircraft.demo.budget.dto.CreateBudgetRequest;
import com.uniwa.aircraft.demo.budget.entity.Budget;
import com.uniwa.aircraft.demo.budget.entity.BudgetActionType;
import com.uniwa.aircraft.demo.budget.entity.BudgetLog;
import com.uniwa.aircraft.demo.budget.repository.BudgetLogRepository;
import com.uniwa.aircraft.demo.budget.repository.BudgetRepository;
import com.uniwa.aircraft.demo.common.exception.DuplicateResourceException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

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
}