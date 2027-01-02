package com.uniwa.aircraft.demo.fleet.repository;

import com.uniwa.aircraft.demo.fleet.entity.AircraftFleet;
import com.uniwa.aircraft.demo.fleet.entity.AircraftStatus;
import com.uniwa.aircraft.demo.model.entity.AircraftModel;
import com.uniwa.aircraft.demo.model.repository.AircraftModelRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.testcontainers.containers.MariaDBContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Φορτώνει μόνο το κομμάτι της βάσης/JPA (repositories & entities) για γρήγορο testing
@DataJpaTest
// Ενεργοποιεί τη διαχείριση Docker containers από τα Testcontainers
@Testcontainers
// Απαγορεύει στο Spring να αντικαταστήσει τη MariaDB με ενσωματωμένη βάση (π.χ. H2)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class AircraftFleetRepositoryTest {

    // Σηκώνει ένα πραγματικό container MariaDB 12.3 και συνδέει αυτόματα το Spring με αυτό
    @Container
    @ServiceConnection
    static MariaDBContainer<?> mariaDB = new MariaDBContainer<>("mariadb:12.3");

    @Autowired
    private AircraftFleetRepository fleetRepository;

    @Autowired
    private AircraftModelRepository modelRepository;

    private AircraftModel rafale;
    private AircraftModel f16;

    // Τρέχει πριν από ΚΑΘΕ @Test ώστε κάθε test να ξεκινάει με καθαρό πίνακα aircraft_fleet
    @BeforeEach
    void setUp() {
        fleetRepository.deleteAll();

        // Χρησιμοποιεί τα μοντέλα που έβαλε το V8 migration (ή τα φτιάχνει αν λείπουν)
        rafale = modelRepository.findAll().stream()
                .filter(m -> m.getName().contains("Rafale"))
                .findFirst()
                .orElseGet(() -> createModel("Rafale F3R", "Dassault Aviation", "115000000.00"));

        f16 = modelRepository.findAll().stream()
                .filter(m -> m.getName().contains("F-16"))
                .findFirst()
                .orElseGet(() -> createModel("F-16V Block 70/72", "Lockheed Martin", "70000000.00"));
    }

    // Βοηθητική μέθοδος για δημιουργία μοντέλου αεροσκάφους (fallback)
    private AircraftModel createModel(String name, String manufacturer, String cost) {
        AircraftModel m = new AircraftModel();
        m.setName(name);
        m.setManufacturer(manufacturer);
        m.setUnitCost(new BigDecimal(cost));
        m.setActive(true);
        return modelRepository.save(m);
    }

    // Βοηθητική μέθοδος για δημιουργία και άμεση αποθήκευση (saveAndFlush) αεροσκάφους στον στόλο
    // Το flush() είναι σημαντικό γιατί στέλνει αμέσως το SQL INSERT στη MariaDB ώστε να ελεγχθούν τα constraints
    private AircraftFleet createFleetAircraft(String serial, AircraftModel model, AircraftStatus status, double hours) {
        AircraftFleet aircraft = new AircraftFleet();
        aircraft.setSerialNumber(serial);
        aircraft.setModel(model);
        aircraft.setStatus(status);
        aircraft.setTotalFlightHours(hours);
        aircraft.setInductionDate(LocalDate.of(2026, 12, 20));
        return fleetRepository.saveAndFlush(aircraft);
    }

    // TEST 1: Ελέγχει ότι ένα αεροσκάφος αποθηκεύεται σωστά και ότι η αναζήτηση/έλεγχος
    // ύπαρξης με Serial Number λειτουργεί χωρίς να μας νοιάζουν κεφαλαία/πεζά (IgnoreCase)
    @Test
    void shouldSaveAndFindAircraftBySerialNumberIgnoreCase() {
        createFleetAircraft("HAF-401", rafale, AircraftStatus.FLIGHT_READY, 12.5);

        assertThat(fleetRepository.existsBySerialNumberIgnoreCase("haf-401")).isTrue();
        assertThat(fleetRepository.existsBySerialNumberIgnoreCase("HAF-999")).isFalse();

        Optional<AircraftFleet> found = fleetRepository.findBySerialNumberIgnoreCase("haf-401");
        assertThat(found).isPresent();
        assertThat(found.get().getModel().getId()).isEqualTo(rafale.getId());
        assertThat(found.get().getStatus()).isEqualTo(AircraftStatus.FLIGHT_READY);
        assertThat(found.get().getTotalFlightHours()).isEqualTo(12.5);
    }

    // TEST 2: Ελέγχει το UNIQUE constraint (uq_aircraft_fleet_serial_number) της MariaDB.
    // Αν προσπαθήσουμε να βάλουμε δεύτερο αεροσκάφος με ίδιο serial number ("HAF-402"),
    // η βάση πρέπει να το απορρίψει και το Spring να πετάξει DataIntegrityViolationException.
    @Test
    void shouldRejectDuplicateSerialNumber() {
        createFleetAircraft("HAF-402", rafale, AircraftStatus.FLIGHT_READY, 0.0);

        assertThatThrownBy(() ->
                createFleetAircraft("HAF-402", f16, AircraftStatus.INSPECTION, 5.0)
        ).isInstanceOf(DataIntegrityViolationException.class);
    }

    // TEST 3: Ελέγχει το CHECK constraint (chk_aircraft_fleet_flight_hours_non_negative) της MariaDB.
    // Αρνητικές ώρες πτήσης (-10.0) πρέπει να απορρίπτονται σε επίπεδο βάσης.
    @Test
    void shouldRejectNegativeFlightHours() {
        assertThatThrownBy(() ->
                createFleetAircraft("HAF-403", rafale, AircraftStatus.FLIGHT_READY, -10.0)
        ).isInstanceOf(DataIntegrityViolationException.class);
    }

    // TEST 4: Ελέγχει το custom JPQL query searchFleet με όλους τους συνδυασμούς φίλτρων:
    // μόνο status, μόνο modelId, μερικό serialNumber, και συνδυασμό όλων μαζί.
    @Test
    void shouldSearchFleetWithOptionalFilters() {
        createFleetAircraft("HAF-401", rafale, AircraftStatus.FLIGHT_READY, 10.0);
        createFleetAircraft("HAF-402", rafale, AircraftStatus.INSPECTION, 50.0);
        createFleetAircraft("HAF-501", f16, AircraftStatus.FLIGHT_READY, 120.0);

        // Φίλτρο μόνο με κατάσταση (status)
        List<AircraftFleet> ready = fleetRepository.searchFleet(AircraftStatus.FLIGHT_READY, null, null);
        assertThat(ready).hasSize(2);

        // Φίλτρο μόνο με μοντέλο (modelId)
        List<AircraftFleet> rafales = fleetRepository.searchFleet(null, rafale.getId(), null);
        assertThat(rafales).hasSize(2);

        // Φίλτρο με τμήμα του serial number (π.χ. "50" -> βρίσκει το "HAF-501")
        List<AircraftFleet> partial = fleetRepository.searchFleet(null, null, "50");
        assertThat(partial).hasSize(1);
        assertThat(partial.get(0).getSerialNumber()).isEqualTo("HAF-501");

        // Συνδυασμός όλων των φίλτρων μαζί
        List<AircraftFleet> combined = fleetRepository.searchFleet(AircraftStatus.FLIGHT_READY, rafale.getId(), "401");
        assertThat(combined).hasSize(1);
        assertThat(combined.get(0).getSerialNumber()).isEqualTo("HAF-401");
    }
}