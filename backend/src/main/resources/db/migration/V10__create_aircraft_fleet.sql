-- Create table aircraft_fleet for US-MS-01, US-MS-02, US-MS-05
CREATE TABLE IF NOT EXISTS aircraft_fleet (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    serial_number      VARCHAR(50)  NOT NULL,
    model_id           BIGINT       NOT NULL,
    status             VARCHAR(40)  NOT NULL DEFAULT 'FLIGHT_READY',
    total_flight_hours DOUBLE       NOT NULL DEFAULT 0.0,
    induction_date     DATE         NOT NULL,
    notes              TEXT         NULL,
    created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_aircraft_fleet_serial_number (serial_number),
    CONSTRAINT fk_aircraft_fleet_model
        FOREIGN KEY (model_id) REFERENCES aircraft_models (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_aircraft_fleet_flight_hours_non_negative
        CHECK (total_flight_hours >= 0),
    CONSTRAINT chk_aircraft_fleet_status_valid
        CHECK (status IN (
            'FLIGHT_READY',
            'PRE_FLIGHT',
            'INSPECTION',
            'POST_FLIGHT',
            'UNSCHEDULED_MAINTENANCE',
            'ON_MISSION'
        ))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;