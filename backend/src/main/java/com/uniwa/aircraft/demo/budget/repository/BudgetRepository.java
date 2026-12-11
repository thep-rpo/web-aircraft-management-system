package com.uniwa.aircraft.demo.budget.repository;

import com.uniwa.aircraft.demo.budget.entity.Budget;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    boolean existsByFiscalYear(Integer fiscalYear);

    Optional<Budget> findByFiscalYear(Integer fiscalYear);

    List<Budget> findAllByOrderByFiscalYearDesc();
}