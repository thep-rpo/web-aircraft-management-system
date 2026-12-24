package com.uniwa.aircraft.demo.contract.repository;

import com.uniwa.aircraft.demo.contract.entity.ContractDelivery;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContractDeliveryRepository extends JpaRepository<ContractDelivery, Long> {

    List<ContractDelivery> findByContractIdOrderByDeliveredAtAsc(Long contractId);
}
