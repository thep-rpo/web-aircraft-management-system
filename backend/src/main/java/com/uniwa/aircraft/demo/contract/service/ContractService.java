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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.UUID;

@Service
public class ContractService {

    // Μέγιστη τιμή που χωράει σε DECIMAL(15,2)
    private static final BigDecimal MAX_TOTAL_COST = new BigDecimal("9999999999999.99");

    private final ContractRepository contractRepository;
    private final AircraftModelRepository aircraftModelRepository;
    private final BudgetService budgetService;

    public ContractService(ContractRepository contractRepository,
                           AircraftModelRepository aircraftModelRepository,
                           BudgetService budgetService) {
        this.contractRepository = contractRepository;
        this.aircraftModelRepository = aircraftModelRepository;
        this.budgetService = budgetService;
    }

    @Transactional
    public ContractResponse createContract(CreateContractRequest request, Long createdByUserId) {
        AircraftModel model = aircraftModelRepository.findById(request.modelId())
                .orElseThrow(() -> new EntityNotFoundException(
                        "Δεν βρέθηκε μοντέλο αεροσκάφους με id " + request.modelId() + "."
                ));

        if (!model.isActive()) {
            throw new BusinessRuleException(
                    "MODEL_INACTIVE",
                    "Το μοντέλο " + model.getName() + " δεν είναι διαθέσιμο για νέες συμβάσεις."
            );
        }

        BigDecimal unitCost = model.getUnitCost().setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalCost = unitCost.multiply(BigDecimal.valueOf(request.quantity()))
                .setScale(2, RoundingMode.HALF_UP);

        if (totalCost.compareTo(MAX_TOTAL_COST) > 0) {
            throw new BusinessRuleException(
                    "TOTAL_COST_TOO_LARGE",
                    "Το συνολικό κόστος της σύμβασης υπερβαίνει το μέγιστο επιτρεπτό ποσό."
            );
        }

        boolean isDraft = Boolean.TRUE.equals(request.draft());
        int currentYear = LocalDate.now().getYear();

        Contract contract = new Contract();
        // Προσωρινός μοναδικός κωδικός: ο τελικός βγαίνει από το id αμέσως μετά την εισαγωγή
        contract.setContractCode("TMP-" + UUID.randomUUID());
        contract.setModel(model);
        contract.setQuantity(request.quantity());
        contract.setDeliveredQuantity(0);
        contract.setUnitCost(unitCost);
        contract.setTotalCost(totalCost);
        contract.setDeliveryDeadline(request.deliveryDeadline());
        contract.setStatus(isDraft ? ContractStatus.DRAFT : ContractStatus.ACTIVE_PENDING_DELIVERY);
        contract.setCreatedByUserId(createdByUserId);

        Contract saved = contractRepository.save(contract);
        saved.setContractCode(String.format("CTR-%d-%05d", currentYear, saved.getId()));

        // Το προσχέδιο δεν δεσμεύει κονδύλι· η οριστική υποβολή δεσμεύει από τον προϋπολογισμό του τρέχοντος έτους.
        // Αν το υπόλοιπο δεν επαρκεί, η εξαίρεση ακυρώνει όλη τη συναλλαγή (και την εισαγωγή της σύμβασης).
        if (!isDraft) {
            Budget budget = budgetService.reserveForContract(
                    currentYear,
                    totalCost,
                    saved.getId(),
                    buildAuditNotes(request, saved, model),
                    createdByUserId
            );
            saved.setBudget(budget);
        }

        return ContractResponse.fromEntity(saved);
    }

    private String buildAuditNotes(CreateContractRequest request, Contract contract, AircraftModel model) {
        if (request.notes() != null && !request.notes().isBlank()) {
            return request.notes().trim();
        }
        return "Δέσμευση για σύμβαση " + contract.getContractCode() + ": "
                + contract.getQuantity() + " x " + model.getName();
    }
}
