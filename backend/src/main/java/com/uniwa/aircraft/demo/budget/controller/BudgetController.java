package com.uniwa.aircraft.demo.budget.controller;

import com.uniwa.aircraft.demo.budget.dto.BudgetOverviewResponse;
import com.uniwa.aircraft.demo.budget.dto.BudgetResponse;
import com.uniwa.aircraft.demo.budget.dto.CreateBudgetRequest;
import com.uniwa.aircraft.demo.budget.service.BudgetService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    @PostMapping
    @PreAuthorize("hasRole('PROCUREMENT_OFFICER')")
    public ResponseEntity<BudgetResponse> createBudget(
            @Valid @RequestBody CreateBudgetRequest request,
            Authentication authentication
    ) {
        Long userId = extractUserId(authentication);
        BudgetResponse response = budgetService.createBudget(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PROCUREMENT_OFFICER', 'SYSTEM_ADMIN')")
    public ResponseEntity<List<BudgetOverviewResponse>> getAllBudgets() {
        return ResponseEntity.ok(budgetService.getAllBudgets());
    }

    @GetMapping("/{fiscalYear}")
    @PreAuthorize("hasAnyRole('PROCUREMENT_OFFICER', 'SYSTEM_ADMIN')")
    public ResponseEntity<BudgetOverviewResponse> getBudgetByFiscalYear(@PathVariable Integer fiscalYear) {
        return ResponseEntity.ok(budgetService.getBudgetByFiscalYear(fiscalYear));
    }

    private Long extractUserId(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt) {
            Object claim = jwt.getClaim("userId");
            if (claim instanceof Number number) {
                return number.longValue();
            }
        }
        return null;
    }
}