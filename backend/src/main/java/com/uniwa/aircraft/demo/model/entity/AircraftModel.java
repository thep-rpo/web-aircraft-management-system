package com.uniwa.aircraft.demo.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// Represents an aircraft model in the database
@Entity
// Defines the table name and prevents duplicate name-manufacturer combinations
@Table(
        name = "aircraft_models",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_aircraft_models_name_manufacturer",
                columnNames = {"name", "manufacturer"}
        )
)
public class AircraftModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    // Unique identifier for each aircraft model
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 100)
    private String manufacturer;

    @Column(name = "unit_cost", nullable = false, precision = 15, scale = 2)
    // Cost of purchasing the particular aircraft model
    private BigDecimal unitCost;

    @Column(name = "aircraft_type", length = 50)
    private String aircraftType;

    private Integer year;

    @Column(name = "max_speed")
    private Integer maxSpeed;

    @Column(name = "crew_capacity")
    private Integer crewCapacity;

    @Column(name = "range_km")
    private Integer rangeKm;

    @Column(columnDefinition = "TEXT")
    // Weapons and equipment carried by the aircraft
    private String armament;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    // Automatically stores the date and time when the record was created
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // Automatically updates the date and time whenever the record is modified
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    // Default constructor required by JPA
    public AircraftModel() {}

    // Getters & Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getManufacturer() { return manufacturer; }
    public void setManufacturer(String manufacturer) { this.manufacturer = manufacturer; }

    public BigDecimal getUnitCost() { return unitCost; }
    public void setUnitCost(BigDecimal unitCost) { this.unitCost = unitCost; }

    public String getAircraftType() { return aircraftType; }
    public void setAircraftType(String aircraftType) { this.aircraftType = aircraftType; }

    public Integer getYear() { return year; }
    public void setYear(Integer year) { this.year = year; }

    public Integer getMaxSpeed() { return maxSpeed; }
    public void setMaxSpeed(Integer maxSpeed) { this.maxSpeed = maxSpeed; }

    public Integer getCrewCapacity() { return crewCapacity; }
    public void setCrewCapacity(Integer crewCapacity) { this.crewCapacity = crewCapacity; }

    public Integer getRangeKm() { return rangeKm; }
    public void setRangeKm(Integer rangeKm) { this.rangeKm = rangeKm; }

    public String getArmament() { return armament; }
    public void setArmament(String armament) { this.armament = armament; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}