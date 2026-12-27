package com.uniwa.aircraft.demo.fleet.entity;

/**
 * Operational readiness statuses for fleet aircraft.
 * Shared across T-210 (DB/JPA), T-211 (Induction), T-213/T-214 (Status Update & Overview),
 * and future maintenance/mission sprints.
 */
public enum AircraftStatus {
    FLIGHT_READY,
    PRE_FLIGHT,
    INSPECTION,
    POST_FLIGHT,
    UNSCHEDULED_MAINTENANCE,
    ON_MISSION
}