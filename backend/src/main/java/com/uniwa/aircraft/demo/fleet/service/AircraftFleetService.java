package com.uniwa.aircraft.demo.fleet.service;

import com.uniwa.aircraft.demo.common.exception.DuplicateResourceException;
import com.uniwa.aircraft.demo.fleet.dto.FleetAircraftResponse;
import com.uniwa.aircraft.demo.fleet.dto.FleetInductionRequest;
import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.fleet.repository.AircraftFleetRepository;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import com.uniwa.aircraft.demo.model.repository.AircraftModelRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AircraftFleetService {

    private final AircraftFleetRepository fleetRepository;
    private final AircraftModelRepository modelRepository;

    public AircraftFleetService(AircraftFleetRepository fleetRepository,
                                AircraftModelRepository modelRepository) {
        this.fleetRepository = fleetRepository;
        this.modelRepository = modelRepository;
    }

    @Transactional
    public FleetAircraftResponse inductAircraft(FleetInductionRequest request) {
        String normalizedSerial = request.serialNumber().trim();

        // 1. Έλεγχος μοναδικότητας serial number -> DuplicateResourceException (409 Conflict)
        if (fleetRepository.existsBySerialNumberIgnoreCase(normalizedSerial)) {
            throw new DuplicateResourceException(
                    "DUPLICATE_SERIAL_NUMBER",
                    "Aircraft with serial number '" + normalizedSerial + "' already exists."
            );
        }

        // 2. Έλεγχος ύπαρξης μοντέλου αεροσκάφους -> ResponseStatusException (404 Not Found)
        AircraftModel model = modelRepository.findById(request.modelId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aircraft model with ID " + request.modelId() + " not found."
                ));

        // 3. Δημιουργία και αποθήκευση νέου αεροσκάφους στον στόλο
        AircraftFleet aircraft = new AircraftFleet();
        aircraft.setSerialNumber(normalizedSerial);
        aircraft.setModel(model);
        aircraft.setStatus(AircraftStatus.FLIGHT_READY);
        aircraft.setTotalFlightHours(request.totalFlightHours());
        aircraft.setInductionDate(request.inductionDate());
        aircraft.setNotes(request.notes() != null ? request.notes().trim() : null);

        AircraftFleet saved = fleetRepository.save(aircraft);
        return FleetAircraftResponse.fromEntity(saved);
    }
}