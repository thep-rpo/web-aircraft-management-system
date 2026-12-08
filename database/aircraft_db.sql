-- ============================================================================
-- aircraft_db — MariaDB Schema for Web Aircraft Management System
-- Aligned with:
--   - docs/API_AND_DATA_MODEL.md
--   - docs/PRODUCT_BACKLOG.md (US-AUTH-01..04, US-AP-01..10, US-MS-01..05, US-DM-01..05)
--   - backend/src/main/resources/application.properties (database: aircraft_db)
-- ============================================================================

SET NAMES utf8mb4;
SET SQL_MODE = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `aircraft_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `aircraft_db`;

-- ----------------------------------------------------------------------------
-- 1. ROLES & USERS (US-AUTH-01 .. US-AUTH-04)
-- ----------------------------------------------------------------------------

DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
  `id`   BIGINT       NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50)  NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_roles_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id`                    BIGINT       NOT NULL AUTO_INCREMENT,
  `username`              VARCHAR(50)  NOT NULL,
  `password_hash`         VARCHAR(255) NOT NULL COMMENT 'BCrypt hash only',
  `role_id`               BIGINT       NULL COMMENT 'NULL when is_system_admin = TRUE; required otherwise',
  `is_role_admin`         BOOLEAN      NOT NULL DEFAULT FALSE,
  `is_system_admin`       BOOLEAN      NOT NULL DEFAULT FALSE,
  `failed_login_attempts` INT          NOT NULL DEFAULT 0,
  `locked_until`          DATETIME     NULL,
  `must_change_password`  BOOLEAN      NOT NULL DEFAULT FALSE,
  `created_at`            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  KEY `idx_users_role_id` (`role_id`),
  CONSTRAINT `fk_users_role`
    FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
    ON DELETE RESTRICT,
  CONSTRAINT `chk_users_admin_role_consistency`
    CHECK (
      (`is_system_admin` = TRUE  AND `role_id` IS NULL     AND `is_role_admin` = FALSE)
      OR
      (`is_system_admin` = FALSE AND `role_id` IS NOT NULL)
    ),
  CONSTRAINT `chk_users_failed_attempts_non_negative`
    CHECK (`failed_login_attempts` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. BUDGETS, CATALOG & PROCUREMENT CONTRACTS (US-AP-01 .. US-AP-10)
-- ----------------------------------------------------------------------------

DROP TABLE IF EXISTS `budgets`;
CREATE TABLE `budgets` (
  `id`             BIGINT         NOT NULL AUTO_INCREMENT,
  `fiscal_year`    INT            NOT NULL,
  `initial_amount` DECIMAL(15,2)  NOT NULL,
  `approval_date`  DATE           NULL,
  `created_at`     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_budgets_fiscal_year` (`fiscal_year`),
  CONSTRAINT `chk_budgets_initial_amount_positive`
    CHECK (`initial_amount` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `budget_logs`;
CREATE TABLE `budget_logs` (
  `id`                 BIGINT        NOT NULL AUTO_INCREMENT,
  `budget_id`          BIGINT        NOT NULL,
  `action_type`        VARCHAR(50)   NOT NULL,
  `amount_delta`       DECIMAL(15,2) NOT NULL,
  `old_amount`         DECIMAL(15,2) NULL,
  `new_amount`         DECIMAL(15,2) NULL,
  `reference_id`       BIGINT        NULL COMMENT 'Optional related entity ID (e.g. contract_id)',
  `notes`              VARCHAR(255)  NULL,
  `created_by_user_id` BIGINT        NULL,
  `created_at`         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_budget_logs_budget_id` (`budget_id`),
  KEY `idx_budget_logs_created_by` (`created_by_user_id`),
  CONSTRAINT `fk_budget_logs_budget`
    FOREIGN KEY (`budget_id`) REFERENCES `budgets` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_budget_logs_user`
    FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `aircraft_models`;
CREATE TABLE `aircraft_models` (
  `id`            BIGINT        NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(100)  NOT NULL,
  `manufacturer`  VARCHAR(100)  NOT NULL,
  `unit_cost`     DECIMAL(15,2) NOT NULL,
  `aircraft_type` VARCHAR(50)   NULL,
  `year`          INT           NULL,
  `max_speed`     INT           NULL,
  `crew_capacity` INT           NULL,
  `range_km`      INT           NULL,
  `armament`      TEXT          NULL,
  `is_active`     BOOLEAN       NOT NULL DEFAULT TRUE,
  `created_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_aircraft_models_name_manufacturer` (`name`, `manufacturer`),
  CONSTRAINT `chk_aircraft_models_unit_cost_positive`
    CHECK (`unit_cost` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contracts`;
CREATE TABLE `contracts` (
  `id`                 BIGINT        NOT NULL AUTO_INCREMENT,
  `contract_code`      VARCHAR(50)   NOT NULL,
  `budget_id`          BIGINT        NULL,
  `model_id`           BIGINT        NOT NULL,
  `quantity`           INT           NOT NULL,
  `delivered_quantity` INT           NOT NULL DEFAULT 0,
  `total_cost`         DECIMAL(15,2) NOT NULL,
  `settlement_amount`  DECIMAL(15,2) NULL,
  `delivery_deadline`  DATE          NULL,
  `status`             VARCHAR(40)   NOT NULL DEFAULT 'DRAFT',
  `cancellation_date`  DATE          NULL,
  `cancellation_doc`   VARCHAR(500)  NULL,
  `created_by_user_id` BIGINT        NULL,
  `created_at`         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_contracts_code` (`contract_code`),
  KEY `idx_contracts_budget_id` (`budget_id`),
  KEY `idx_contracts_model_id` (`model_id`),
  KEY `idx_contracts_status` (`status`),
  KEY `idx_contracts_created_by` (`created_by_user_id`),
  CONSTRAINT `fk_contracts_budget`
    FOREIGN KEY (`budget_id`) REFERENCES `budgets` (`id`)
    ON DELETE RESTRICT,
  CONSTRAINT `fk_contracts_model`
    FOREIGN KEY (`model_id`) REFERENCES `aircraft_models` (`id`)
    ON DELETE RESTRICT,
  CONSTRAINT `fk_contracts_user`
    FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL,
  CONSTRAINT `chk_contracts_quantity_positive`
    CHECK (`quantity` > 0),
  CONSTRAINT `chk_contracts_delivered_range`
    CHECK (`delivered_quantity` >= 0 AND `delivered_quantity` <= `quantity`),
  CONSTRAINT `chk_contracts_total_cost_non_negative`
    CHECK (`total_cost` >= 0),
  CONSTRAINT `chk_contracts_settlement_non_negative`
    CHECK (`settlement_amount` IS NULL OR `settlement_amount` >= 0),
  CONSTRAINT `chk_contracts_status`
    CHECK (`status` IN (
      'DRAFT',
      'ACTIVE_PENDING_DELIVERY',
      'DELIVERED',
      'NEGOTIATING_CANCELLATION',
      'CANCELED'
    ))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contract_deliveries`;
CREATE TABLE `contract_deliveries` (
  `id`                  BIGINT   NOT NULL AUTO_INCREMENT,
  `contract_id`         BIGINT   NOT NULL,
  `delivered_count`     INT      NOT NULL,
  `delivered_at`        DATE     NOT NULL,
  `notes`               TEXT     NULL,
  `recorded_by_user_id` BIGINT   NULL,
  `created_at`          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_contract_deliveries_contract_id` (`contract_id`),
  KEY `idx_contract_deliveries_recorded_by` (`recorded_by_user_id`),
  CONSTRAINT `fk_contract_deliveries_contract`
    FOREIGN KEY (`contract_id`) REFERENCES `contracts` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_contract_deliveries_user`
    FOREIGN KEY (`recorded_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL,
  CONSTRAINT `chk_contract_deliveries_count_positive`
    CHECK (`delivered_count` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. FLEET, MAINTENANCE & MISSIONS (US-MS-01 .. US-MS-05, US-DM-01 .. US-DM-05)
-- ----------------------------------------------------------------------------

DROP TABLE IF EXISTS `aircraft`;
CREATE TABLE `aircraft` (
  `id`                         BIGINT       NOT NULL AUTO_INCREMENT,
  `serial_number`              VARCHAR(50)  NOT NULL,
  `model_id`                   BIGINT       NOT NULL,
  `status`                     VARCHAR(40)  NOT NULL DEFAULT 'FLIGHT_READY',
  `total_flight_hours`         DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  `inspection_threshold_hours` DECIMAL(8,2) NOT NULL DEFAULT 200.00,
  `maintenance_alert`          BOOLEAN      NOT NULL DEFAULT FALSE,
  `entry_date`                 DATE         NOT NULL,
  `created_at`                 DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`                 DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_aircraft_serial_number` (`serial_number`),
  KEY `idx_aircraft_model_id` (`model_id`),
  KEY `idx_aircraft_status` (`status`),
  CONSTRAINT `fk_aircraft_model`
    FOREIGN KEY (`model_id`) REFERENCES `aircraft_models` (`id`)
    ON DELETE RESTRICT,
  CONSTRAINT `chk_aircraft_status`
    CHECK (`status` IN (
      'FLIGHT_READY',
      'ON_MISSION',
      'PRE_FLIGHT',
      'INSPECTION',
      'POST_FLIGHT',
      'UNSCHEDULED_MAINTENANCE'
    )),
  CONSTRAINT `chk_aircraft_hours_non_negative`
    CHECK (`total_flight_hours` >= 0),
  CONSTRAINT `chk_aircraft_threshold_positive`
    CHECK (`inspection_threshold_hours` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `maintenance_records`;
CREATE TABLE `maintenance_records` (
  `id`                 BIGINT      NOT NULL AUTO_INCREMENT,
  `aircraft_id`        BIGINT      NOT NULL,
  `maintenance_type`   VARCHAR(30) NOT NULL,
  `performed_at`       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fault_code`         VARCHAR(50) NULL,
  `description`        TEXT        NOT NULL,
  `created_by_user_id` BIGINT      NULL,
  PRIMARY KEY (`id`),
  KEY `idx_maintenance_records_aircraft_id` (`aircraft_id`),
  KEY `idx_maintenance_records_performed_at` (`performed_at`),
  KEY `idx_maintenance_records_created_by` (`created_by_user_id`),
  CONSTRAINT `fk_maintenance_records_aircraft`
    FOREIGN KEY (`aircraft_id`) REFERENCES `aircraft` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_maintenance_records_user`
    FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL,
  CONSTRAINT `chk_maintenance_records_type`
    CHECK (`maintenance_type` IN ('LIGHT', 'HEAVY', 'INSPECTION', 'REPAIR'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `missions`;
CREATE TABLE `missions` (
  `id`                      BIGINT       NOT NULL AUTO_INCREMENT,
  `mission_code`            VARCHAR(50)  NOT NULL,
  `mission_type`            VARCHAR(50)  NOT NULL,
  `scheduled_date`          DATETIME     NOT NULL,
  `duration_hours`          DECIMAL(6,2) NOT NULL,
  `model_id`                BIGINT       NOT NULL,
  `required_aircraft_count` INT          NOT NULL,
  `status`                  VARCHAR(30)  NOT NULL DEFAULT 'SCHEDULED',
  `created_by_user_id`      BIGINT       NULL,
  `created_at`              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_missions_code` (`mission_code`),
  KEY `idx_missions_model_id` (`model_id`),
  KEY `idx_missions_status` (`status`),
  KEY `idx_missions_scheduled_date` (`scheduled_date`),
  KEY `idx_missions_created_by` (`created_by_user_id`),
  CONSTRAINT `fk_missions_model`
    FOREIGN KEY (`model_id`) REFERENCES `aircraft_models` (`id`)
    ON DELETE RESTRICT,
  CONSTRAINT `fk_missions_user`
    FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL,
  CONSTRAINT `chk_missions_duration_positive`
    CHECK (`duration_hours` > 0),
  CONSTRAINT `chk_missions_required_count_positive`
    CHECK (`required_aircraft_count` > 0),
  CONSTRAINT `chk_missions_status`
    CHECK (`status` IN ('SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `mission_aircraft`;
CREATE TABLE `mission_aircraft` (
  `id`                  BIGINT       NOT NULL AUTO_INCREMENT,
  `mission_id`          BIGINT       NOT NULL,
  `aircraft_id`         BIGINT       NOT NULL,
  `logged_flight_hours` DECIMAL(6,2) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mission_aircraft_pair` (`mission_id`, `aircraft_id`),
  KEY `idx_mission_aircraft_aircraft_id` (`aircraft_id`),
  CONSTRAINT `fk_mission_aircraft_mission`
    FOREIGN KEY (`mission_id`) REFERENCES `missions` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_mission_aircraft_aircraft`
    FOREIGN KEY (`aircraft_id`) REFERENCES `aircraft` (`id`)
    ON DELETE RESTRICT,
  CONSTRAINT `chk_mission_aircraft_logged_hours_positive`
    CHECK (`logged_flight_hours` IS NULL OR `logged_flight_hours` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `maintenance_alerts`;
CREATE TABLE `maintenance_alerts` (
  `id`              BIGINT       NOT NULL AUTO_INCREMENT,
  `aircraft_id`     BIGINT       NOT NULL,
  `mission_id`      BIGINT       NULL,
  `total_hours`     DECIMAL(8,2) NOT NULL,
  `threshold_hours` DECIMAL(8,2) NOT NULL,
  `resolved`        BOOLEAN      NOT NULL DEFAULT FALSE,
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at`     DATETIME     NULL,
  PRIMARY KEY (`id`),
  KEY `idx_maintenance_alerts_aircraft_id` (`aircraft_id`),
  KEY `idx_maintenance_alerts_mission_id` (`mission_id`),
  KEY `idx_maintenance_alerts_resolved` (`resolved`),
  CONSTRAINT `fk_maintenance_alerts_aircraft`
    FOREIGN KEY (`aircraft_id`) REFERENCES `aircraft` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_maintenance_alerts_mission`
    FOREIGN KEY (`mission_id`) REFERENCES `missions` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. SPRING MODULITH EVENT PUBLICATION (required by spring-modulith-starter-jpa)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `event_publication` (
  `id`                     UUID         NOT NULL,
  `listener_id`            VARCHAR(512) NOT NULL,
  `event_type`             VARCHAR(512) NOT NULL,
  `serialized_event`       TEXT         NOT NULL,
  `publication_date`       DATETIME(6)  NOT NULL,
  `completion_date`        DATETIME(6)  NULL,
  `status`                 VARCHAR(32)  NULL,
  `completion_attempts`    INT          NOT NULL DEFAULT 0,
  `last_resubmission_date` DATETIME(6)  NULL,
  PRIMARY KEY (`id`),
  KEY `idx_event_publication_serialized_event_hash` (`listener_id`(255), `event_type`(255)),
  KEY `idx_event_publication_by_completion_date` (`completion_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 5. SEED DATA — 3 Domain Roles + Initial System Admin & 3 Role Admins
-- ----------------------------------------------------------------------------
-- IMPORTANT: Replace the placeholder BCrypt hash below before production use
-- (e.g. via Spring Security BCryptPasswordEncoder).
-- ----------------------------------------------------------------------------

INSERT INTO `roles` (`id`, `code`, `name`) VALUES
  (1, 'PROCUREMENT_OFFICER', 'Αξιωματικός Προμηθειών'),
  (2, 'FLEET_ENGINEER',      'Μηχανικός Στόλου'),
  (3, 'SQUADRON_COMMANDER',  'Διοικητής Μοίρας');

INSERT INTO `users` (
  `username`,
  `password_hash`,
  `role_id`,
  `is_role_admin`,
  `is_system_admin`,
  `must_change_password`
) VALUES
  ('sysadmin',          '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', NULL, FALSE, TRUE,  TRUE),
  ('admin_procurement', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 1,    TRUE,  FALSE, TRUE),
  ('admin_engineer',    '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 2,    TRUE,  FALSE, TRUE),
  ('admin_commander',   '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 3,    TRUE,  FALSE, TRUE);
