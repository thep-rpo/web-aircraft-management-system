package com.uniwa.aircraft.demo.budget.repository;

import com.uniwa.aircraft.demo.budget.entity.Budget;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    boolean existsByFiscalYear(Integer fiscalYear);

    Optional<Budget> findByFiscalYear(Integer fiscalYear);

    List<Budget> findAllByOrderByFiscalYearDesc();

    // Locks the budget row (SELECT ... FOR UPDATE) so concurrent reservations run one at a time
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Budget b WHERE b.fiscalYear = :fiscalYear")
    Optional<Budget> findByFiscalYearForUpdate(@Param("fiscalYear") Integer fiscalYear);
}