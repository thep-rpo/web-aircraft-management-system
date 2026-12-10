package com.uniwa.aircraft.demo.budget.repository;

import com.uniwa.aircraft.demo.budget.entity.BudgetLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BudgetLogRepository extends JpaRepository<BudgetLog, Long> {

    List<BudgetLog> findByBudgetIdOrderByCreatedAtDesc(Long budgetId);
}