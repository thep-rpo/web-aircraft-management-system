CREATE TABLE aircraft (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    model VARCHAR(255) NOT NULL,
    manufacturer VARCHAR(255) NOT NULL,
    capacity INT NOT NULL
);

INSERT INTO aircraft (model, manufacturer, capacity)
VALUES ('A320neo', 'Airbus', 180);