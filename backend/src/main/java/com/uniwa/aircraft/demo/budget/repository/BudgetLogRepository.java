package com.uniwa.aircraft.demo.budget.repository;

import com.uniwa.aircraft.demo.budget.entity.BudgetLog;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;

public interface BudgetLogRepository extends JpaRepository<BudgetLog, Long> {

    List<BudgetLog> findByBudgetIdOrderByCreatedAtDesc(Long budgetId);

    // Locking read: always sees the latest committed logs, even inside an older transaction snapshot
    @Lock(LockModeType.PESSIMISTIC_READ)
    List<BudgetLog> findByBudgetId(Long budgetId);
}
