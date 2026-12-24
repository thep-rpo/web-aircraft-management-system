package com.uniwa.aircraft.demo.model.repository;

import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

// Provides database operations for aircraft models
public interface AircraftModelRepository extends JpaRepository<AircraftModel, Long> {
    // Checks if an aircraft model with the same name and manufacturer already exists
    boolean existsByNameIgnoreCaseAndManufacturerIgnoreCase(String name, String manufacturer);
    // Checks for duplicate records while excluding the aircraft model with the given ID
    boolean existsByNameIgnoreCaseAndManufacturerIgnoreCaseAndIdNot(String name, String manufacturer, Long id);

    // Searches aircraft models using optional filters and sorts the results by name and manufacturer
    @Query("""
        SELECT m FROM AircraftModel m
        WHERE (:search IS NULL OR LOWER(m.name) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(m.manufacturer) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:aircraftType IS NULL OR LOWER(m.aircraftType) = LOWER(:aircraftType))
          AND (:activeOnly = FALSE OR m.active = TRUE)
        ORDER BY m.manufacturer ASC, m.name ASC
    """)
    List<AircraftModel> searchModels(
            @Param("search") String search,
            @Param("aircraftType") String aircraftType,
            @Param("activeOnly") boolean activeOnly
    );
}