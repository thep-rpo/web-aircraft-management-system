package com.uniwa.aircraft.demo.model.service;

import com.uniwa.aircraft.demo.model.dto.AircraftModelRequest;
import com.uniwa.aircraft.demo.model.dto.AircraftModelResponse;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import com.uniwa.aircraft.demo.model.repository.AircraftModelRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

// Handles the business logic for aircraft model operations
@Service
public class AircraftModelService {

    private final AircraftModelRepository repository;

    // Injects the repository used to access aircraft model data
    public AircraftModelService(AircraftModelRepository repository) {
        this.repository = repository;
    }

    // Marks this operation as read-only since it does not modify the database.
    @Transactional(readOnly = true)
    // Retrieves aircraft models using optional search filters and converts them to response DTOs
    public List<AircraftModelResponse> getModels(String search, String aircraftType, boolean activeOnly) {
        // Convert blank query strings to null so the JPQL filter ignores them
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        String normalizedType = (aircraftType == null || aircraftType.isBlank()) ? null : aircraftType.trim();

        return repository.searchModels(normalizedSearch, normalizedType, activeOnly)
                .stream()
                .map(AircraftModelResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    // Retrieves aircraft model based on ID and returns it as a response DTO
    public AircraftModelResponse getModelById(Long id) {
        AircraftModel model = findOrThrow(id);
        return AircraftModelResponse.fromEntity(model);
    }

    // Ensures the database operation is executed within a transaction.
    @Transactional
    // Creates a new aircraft model after checking for duplicates.
    public AircraftModelResponse createModel(AircraftModelRequest request) {
        String name = request.name().trim();
        String manufacturer = request.manufacturer().trim();

        // Reject duplicate (name + manufacturer) pairs with 409 Conflict
        if (repository.existsByNameIgnoreCaseAndManufacturerIgnoreCase(name, manufacturer)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An aircraft model with this name and manufacturer already exists."
            );
        }

        AircraftModel model = new AircraftModel();
        applyRequest(model, request, name, manufacturer);

        AircraftModel saved = repository.save(model);
        return AircraftModelResponse.fromEntity(saved);
    }

    @Transactional
    // Updates an existing aircraft model after checking for duplicates.
    public AircraftModelResponse updateModel(Long id, AircraftModelRequest request) {
        AircraftModel model = findOrThrow(id);
        String name = request.name().trim();
        String manufacturer = request.manufacturer().trim();

        // Check duplicates while ignoring the model we are currently editing
        if (repository.existsByNameIgnoreCaseAndManufacturerIgnoreCaseAndIdNot(name, manufacturer, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Another aircraft model with this name and manufacturer already exists."
            );
        }

        applyRequest(model, request, name, manufacturer);

        AircraftModel updated = repository.save(model);
        return AircraftModelResponse.fromEntity(updated);
    }

    @Transactional
    // Deletes an aircraft model if it is not referenced by other records.
    public void deleteModel(Long id) {
        AircraftModel model = findOrThrow(id);
        try {
            repository.delete(model);
            // Force the SQL DELETE now so foreign-key violations are caught inside this method
            repository.flush();
        } catch (DataIntegrityViolationException ex) {
            // Triggered when a contract or fleet aircraft references this model
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete aircraft model because it is referenced by existing contracts or aircraft."
            );
        }
    }

    // Finds an aircraft model by ID or throws a 404 Not Found exception.
    private AircraftModel findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aircraft model not found with id: " + id
                ));
    }

    // Copies the request DTO data into the aircraft model entity.
    private void applyRequest(AircraftModel model, AircraftModelRequest request, String name, String manufacturer) {
        model.setName(name);
        model.setManufacturer(manufacturer);
        model.setUnitCost(request.unitCost());
        model.setAircraftType(request.aircraftType() == null ? null : request.aircraftType().trim());
        model.setYear(request.year());
        model.setMaxSpeed(request.maxSpeed());
        model.setCrewCapacity(request.crewCapacity());
        model.setRangeKm(request.rangeKm());
        model.setArmament(request.armament() == null ? null : request.armament().trim());
        model.setActive(request.active() == null || request.active());
    }
}