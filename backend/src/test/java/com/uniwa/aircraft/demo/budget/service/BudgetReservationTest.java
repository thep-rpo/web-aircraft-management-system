package com.uniwa.aircraft.demo.budget.service;

import com.uniwa.aircraft.demo.budget.entity.Budget;
import com.uniwa.aircraft.demo.budget.entity.BudgetActionType;
import com.uniwa.aircraft.demo.budget.entity.BudgetLog;
import com.uniwa.aircraft.demo.budget.repository.BudgetLogRepository;
import com.uniwa.aircraft.demo.budget.repository.BudgetRepository;
import com.uniwa.aircraft.demo.common.exception.BusinessRuleException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BudgetReservationTest {

    @Mock
    private BudgetRepository budgetRepository;

    @Mock
    private BudgetLogRepository budgetLogRepository;

    @InjectMocks
    private BudgetService budgetService;

    @Test
    void reserveForContract_withEnoughBalance_writesNegativeReservationLog() {
        Budget budget = budget2026("1000000.00");
        when(budgetRepository.findByFiscalYearForUpdate(2026)).thenReturn(Optional.of(budget));
        when(budgetLogRepository.findByBudgetId(1L)).thenReturn(List.of(
                log(BudgetActionType.BUDGET_CREATED, "1000000.00"),
                log(BudgetActionType.CONTRACT_RESERVED, "-300000.00")
        ));

        Budget result = budgetService.reserveForContract(2026, new BigDecimal("500000"), 42L, "σημείωση", 7L);

        ArgumentCaptor<BudgetLog> captor = ArgumentCaptor.forClass(BudgetLog.class);
        verify(budgetLogRepository).save(captor.capture());
        BudgetLog saved = captor.getValue();

        assertThat(result).isSameAs(budget);
        assertThat(saved.getActionType()).isEqualTo(BudgetActionType.CONTRACT_RESERVED);
        assertThat(saved.getAmountDelta()).isEqualByComparingTo("-500000.00");
        assertThat(saved.getOldAmount()).isEqualByComparingTo("700000.00");
        assertThat(saved.getNewAmount()).isEqualByComparingTo("200000.00");
        assertThat(saved.getReferenceId()).isEqualTo(42L);
        assertThat(saved.getCreatedByUserId()).isEqualTo(7L);
    }

    @Test
    void reserveForContract_exactlyAvailableBalance_isAllowed() {
        when(budgetRepository.findByFiscalYearForUpdate(2026)).thenReturn(Optional.of(budget2026("1000000.00")));
        when(budgetLogRepository.findByBudgetId(1L)).thenReturn(List.of());

        budgetService.reserveForContract(2026, new BigDecimal("1000000.00"), 1L, null, null);

        verify(budgetLogRepository).save(any(BudgetLog.class));
    }

    @Test
    void reserveForContract_overAvailableBalance_isRejected() {
        when(budgetRepository.findByFiscalYearForUpdate(2026)).thenReturn(Optional.of(budget2026("1000000.00")));
        when(budgetLogRepository.findByBudgetId(1L)).thenReturn(List.of(
                log(BudgetActionType.CONTRACT_RESERVED, "-300000.00")
        ));

        assertThatThrownBy(() -> budgetService.reserveForContract(2026, new BigDecimal("700000.01"), 1L, null, null))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("errorCode").isEqualTo("INSUFFICIENT_BUDGET");

        verify(budgetLogRepository, never()).save(any());
    }

    @Test
    void reserveForContract_withoutBudgetForYear_isRejected() {
        when(budgetRepository.findByFiscalYearForUpdate(2030)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> budgetService.reserveForContract(2030, BigDecimal.TEN, 1L, null, null))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("errorCode").isEqualTo("BUDGET_NOT_FOUND");
    }

    private static Budget budget2026(String initialAmount) {
        Budget budget = new Budget();
        budget.setId(1L);
        budget.setFiscalYear(2026);
        budget.setInitialAmount(new BigDecimal(initialAmount));
        return budget;
    }

    private static BudgetLog log(BudgetActionType type, String delta) {
        BudgetLog log = new BudgetLog();
        log.setActionType(type);
        log.setAmountDelta(new BigDecimal(delta));
        return log;
    }
}
