package com.uniwa.aircraft.demo.contract.repository;

import com.uniwa.aircraft.demo.contract.entity.Contract;
import com.uniwa.aircraft.demo.contract.entity.ContractStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ContractRepository extends JpaRepository<Contract, Long> {

    boolean existsByContractCode(String contractCode);

    Optional<Contract> findByContractCode(String contractCode);

    List<Contract> findAllByOrderByCreatedAtDesc();

    List<Contract> findByStatusOrderByCreatedAtDesc(ContractStatus status);

    // Used by the catalog to block deleting a model that is still under contract (T-202)
    boolean existsByModelIdAndStatusIn(Long modelId, Collection<ContractStatus> statuses);
}
