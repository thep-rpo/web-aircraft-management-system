package com.uniwa.aircraft.demo.fleet.repository;

import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

// Provides database operations for fleet aircraft
public interface AircraftFleetRepository extends JpaRepository<AircraftFleet, Long> {

    // Used in T-211 to enforce unique serial numbers (409 Conflict)
    boolean existsBySerialNumberIgnoreCase(String serialNumber);

    // Used in T-213 to look up an aircraft by its unique serial number
    Optional<AircraftFleet> findBySerialNumberIgnoreCase(String serialNumber);

    // Used in T-213 to filter the fleet by status, model, or partial serial number
    @Query("""
        SELECT f FROM AircraftFleet f
        JOIN FETCH f.model m
        WHERE (:status IS NULL OR f.status = :status)
          AND (:modelId IS NULL OR m.id = :modelId)
          AND (:serialNumber IS NULL OR LOWER(f.serialNumber) LIKE LOWER(CONCAT('%', :serialNumber, '%')))
        ORDER BY f.serialNumber ASC
    """)
    List<AircraftFleet> searchFleet(
            @Param("status") AircraftStatus status,
            @Param("modelId") Long modelId,
            @Param("serialNumber") String serialNumber
    );
}