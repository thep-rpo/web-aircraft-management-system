-- Create table aircraft_models with fields corresponding to the API_AND_DATA_MODEL
CREATE TABLE IF NOT EXISTS aircraft_models (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100)  NOT NULL,
    manufacturer  VARCHAR(100)  NOT NULL,
    unit_cost     DECIMAL(15,2) NOT NULL,
    aircraft_type VARCHAR(50)   NULL,
    year          INT           NULL,
    max_speed     INT           NULL,
    crew_capacity INT           NULL,
    range_km      INT           NULL,
    armament      TEXT          NULL,
    is_active     BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_aircraft_models_name_manufacturer (name, manufacturer),
    CONSTRAINT chk_aircraft_models_unit_cost_positive CHECK (unit_cost > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed basic fighter aircraft models
INSERT IGNORE INTO aircraft_models
    (name, manufacturer, unit_cost, aircraft_type, year, max_speed, crew_capacity, range_km, armament, is_active)
VALUES
    ('Rafale F3R', 'Dassault Aviation', 115000000.00, 'Multirole', 2018, 1912, 1, 3700, 'Meteor, MICA, SCALP, Exocet, 30mm GIAT 30', TRUE),
    ('F-16V Block 70/72', 'Lockheed Martin', 70000000.00, 'Multirole', 2020, 2120, 1, 4220, 'AIM-120 AMRAAM, AIM-9X, JDAM, M61A1 Vulcan', TRUE),
    ('F-35A Lightning II', 'Lockheed Martin', 82500000.00, 'Stealth Multirole', 2016, 1960, 1, 2200, 'AIM-120 AMRAAM, GBU-31 JDAM, 25mm GAU-22/A', TRUE),
    ('Mirage 2000-5 Mk2', 'Dassault Aviation', 45000000.00, 'Interceptor/Multirole', 2000, 2336, 1, 3335, 'MICA EM/IR, SCALP, Exocet, 2x 30mm DEFA', TRUE);