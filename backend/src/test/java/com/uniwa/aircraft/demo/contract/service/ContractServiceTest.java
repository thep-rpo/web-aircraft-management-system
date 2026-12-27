package com.uniwa.aircraft.demo.contract.service;

import com.uniwa.aircraft.demo.budget.entity.Budget;
import com.uniwa.aircraft.demo.budget.service.BudgetService;
import com.uniwa.aircraft.demo.common.exception.BusinessRuleException;
import com.uniwa.aircraft.demo.contract.dto.ContractResponse;
import com.uniwa.aircraft.demo.contract.dto.CreateContractRequest;
import com.uniwa.aircraft.demo.contract.entity.Contract;
import com.uniwa.aircraft.demo.contract.entity.ContractStatus;
import com.uniwa.aircraft.demo.contract.repository.ContractRepository;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import com.uniwa.aircraft.demo.model.repository.AircraftModelRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContractServiceTest {

    private static final int CURRENT_YEAR = LocalDate.now().getYear();
    private static final Long USER_ID = 7L;

    @Mock
    private ContractRepository contractRepository;

    @Mock
    private AircraftModelRepository aircraftModelRepository;

    @Mock
    private BudgetService budgetService;

    @InjectMocks
    private ContractService contractService;

    @Test
    void createContract_submitted_reservesTotalCostAndActivates() {
        AircraftModel model = activeModel();
        Budget budget = new Budget();
        budget.setFiscalYear(CURRENT_YEAR);

        when(aircraftModelRepository.findById(1L)).thenReturn(Optional.of(model));
        stubSaveAssigningId(42L);
        when(budgetService.reserveForContract(eq(CURRENT_YEAR), any(), eq(42L), anyString(), eq(USER_ID)))
                .thenReturn(budget);

        ContractResponse response = contractService.createContract(request(3, false), USER_ID);

        assertThat(response.status()).isEqualTo(ContractStatus.ACTIVE_PENDING_DELIVERY);
        assertThat(response.contractCode()).isEqualTo("CTR-" + CURRENT_YEAR + "-00042");
        assertThat(response.unitCost()).isEqualByComparingTo("70000000.00");
        assertThat(response.totalCost()).isEqualByComparingTo("210000000.00");
        assertThat(response.deliveredQuantity()).isZero();
        assertThat(response.budgetFiscalYear()).isEqualTo(CURRENT_YEAR);
        verify(budgetService).reserveForContract(
                eq(CURRENT_YEAR), eq(new BigDecimal("210000000.00")), eq(42L), anyString(), eq(USER_ID));
    }

    @Test
    void createContract_draft_doesNotReserveBudget() {
        when(aircraftModelRepository.findById(1L)).thenReturn(Optional.of(activeModel()));
        stubSaveAssigningId(5L);

        ContractResponse response = contractService.createContract(request(2, true), USER_ID);

        assertThat(response.status()).isEqualTo(ContractStatus.DRAFT);
        assertThat(response.budgetFiscalYear()).isNull();
        assertThat(response.totalCost()).isEqualByComparingTo("140000000.00");
        verifyNoInteractions(budgetService);
    }

    @Test
    void createContract_insufficientBudget_propagatesError() {
        when(aircraftModelRepository.findById(1L)).thenReturn(Optional.of(activeModel()));
        stubSaveAssigningId(9L);
        when(budgetService.reserveForContract(any(), any(), anyLong(), anyString(), any()))
                .thenThrow(new BusinessRuleException("INSUFFICIENT_BUDGET", "Ανεπαρκές υπόλοιπο."));

        assertThatThrownBy(() -> contractService.createContract(request(100, false), USER_ID))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("errorCode").isEqualTo("INSUFFICIENT_BUDGET");
    }

    @Test
    void createContract_unknownModel_throwsNotFound() {
        when(aircraftModelRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.createContract(request(1, false), USER_ID))
                .isInstanceOf(EntityNotFoundException.class);

        verify(contractRepository, never()).save(any());
        verifyNoInteractions(budgetService);
    }

    @Test
    void createContract_inactiveModel_isRejected() {
        AircraftModel model = activeModel();
        model.setActive(false);
        when(aircraftModelRepository.findById(1L)).thenReturn(Optional.of(model));

        assertThatThrownBy(() -> contractService.createContract(request(1, false), USER_ID))
                .isInstanceOf(BusinessRuleException.class)
                .extracting("errorCode").isEqualTo("MODEL_INACTIVE");

        verify(contractRepository, never()).save(any());
    }

    private void stubSaveAssigningId(Long id) {
        when(contractRepository.save(any(Contract.class))).thenAnswer(invocation -> {
            Contract contract = invocation.getArgument(0);
            contract.setId(id);
            return contract;
        });
    }

    private static AircraftModel activeModel() {
        AircraftModel model = new AircraftModel();
        model.setId(1L);
        model.setName("F-16V Block 70/72");
        model.setManufacturer("Lockheed Martin");
        model.setUnitCost(new BigDecimal("70000000.00"));
        model.setActive(true);
        return model;
    }

    private static CreateContractRequest request(int quantity, boolean draft) {
        return new CreateContractRequest(1L, quantity, LocalDate.now().plusYears(1), draft, null);
    }
}
