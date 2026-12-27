-- T-204: Procurement contracts & recorded aircraft deliveries (US-AP-03..06)

CREATE TABLE contracts (
    id                 BIGINT        NOT NULL AUTO_INCREMENT,
    contract_code      VARCHAR(50)   NOT NULL,
    model_id           BIGINT        NOT NULL,
    budget_id          BIGINT        NULL,
    quantity           INT           NOT NULL,
    delivered_quantity INT           NOT NULL DEFAULT 0,
    unit_cost          DECIMAL(15,2) NOT NULL,
    total_cost         DECIMAL(15,2) NOT NULL,
    settlement_amount  DECIMAL(15,2) NULL,
    delivery_deadline  DATE          NOT NULL,
    status             VARCHAR(40)   NOT NULL DEFAULT 'DRAFT',
    created_by_user_id BIGINT        NULL,
    created_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_contracts_contract_code (contract_code),
    INDEX idx_contracts_model_id (model_id),
    INDEX idx_contracts_budget_id (budget_id),
    INDEX idx_contracts_status (status),
    CONSTRAINT fk_contracts_model FOREIGN KEY (model_id) REFERENCES aircraft_models(id) ON DELETE RESTRICT,
    CONSTRAINT fk_contracts_budget FOREIGN KEY (budget_id) REFERENCES budgets(id) ON DELETE RESTRICT,
    CONSTRAINT fk_contracts_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_contracts_quantity_positive CHECK (quantity > 0),
    CONSTRAINT chk_contracts_delivered_range CHECK (delivered_quantity >= 0 AND delivered_quantity <= quantity),
    CONSTRAINT chk_contracts_unit_cost_positive CHECK (unit_cost > 0),
    CONSTRAINT chk_contracts_total_cost_positive CHECK (total_cost > 0),
    CONSTRAINT chk_contracts_settlement_non_negative CHECK (settlement_amount IS NULL OR settlement_amount >= 0),
    CONSTRAINT chk_contracts_status CHECK (status IN ('DRAFT', 'ACTIVE_PENDING_DELIVERY', 'DELIVERED', 'CANCELED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contract_deliveries (
    id                 BIGINT   NOT NULL AUTO_INCREMENT,
    contract_id        BIGINT   NOT NULL,
    delivered_count    INT      NOT NULL,
    delivered_at       DATE     NOT NULL,
    notes              TEXT     NULL,
    created_by_user_id BIGINT   NULL,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_contract_deliveries_contract_id (contract_id),
    CONSTRAINT fk_contract_deliveries_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    CONSTRAINT fk_contract_deliveries_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_contract_deliveries_count_positive CHECK (delivered_count > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
