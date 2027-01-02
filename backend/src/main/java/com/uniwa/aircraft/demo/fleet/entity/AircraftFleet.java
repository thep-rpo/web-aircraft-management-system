package com.uniwa.aircraft.demo.fleet.entity;

import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Represents an individual fighter aircraft inducted into the fleet
@Entity
@Table(
        name = "aircraft_fleet",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_aircraft_fleet_serial_number",
                columnNames = {"serial_number"}
        )
)
public class AircraftFleet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "serial_number", nullable = false, length = 50, unique = true)
    private String serialNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id", nullable = false, foreignKey = @ForeignKey(name = "fk_aircraft_fleet_model"))
    private AircraftModel model;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 40)
    private AircraftStatus status = AircraftStatus.FLIGHT_READY;

    @Column(name = "total_flight_hours", nullable = false)
    private Double totalFlightHours = 0.0;

    @Column(name = "induction_date", nullable = false)
    private LocalDate inductionDate;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    // Default constructor required by JPA
    public AircraftFleet() {}

    // Getters & Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSerialNumber() { return serialNumber; }
    public void setSerialNumber(String serialNumber) { this.serialNumber = serialNumber; }

    public AircraftModel getModel() { return model; }
    public void setModel(AircraftModel model) { this.model = model; }

    public AircraftStatus getStatus() { return status; }
    public void setStatus(AircraftStatus status) { this.status = status; }

    public Double getTotalFlightHours() { return totalFlightHours; }
    public void setTotalFlightHours(Double totalFlightHours) { this.totalFlightHours = totalFlightHours; }

    public LocalDate getInductionDate() { return inductionDate; }
    public void setInductionDate(LocalDate inductionDate) { this.inductionDate = inductionDate; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}