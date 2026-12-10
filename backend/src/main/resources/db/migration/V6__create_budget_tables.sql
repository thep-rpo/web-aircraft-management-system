CREATE TABLE budgets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    fiscal_year INT NOT NULL UNIQUE,
    initial_amount DECIMAL(15, 2) NOT NULL,
    approval_date DATE NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE budget_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    budget_id BIGINT NOT NULL,
    action_type VARCHAR(50) NOT NULL,
    amount_delta DECIMAL(15, 2) NOT NULL,
    old_amount DECIMAL(15, 2) NULL,
    new_amount DECIMAL(15, 2) NULL,
    reference_id BIGINT NULL,
    notes VARCHAR(255) NULL,
    created_by_user_id BIGINT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_budget_logs_budget FOREIGN KEY (budget_id) REFERENCES budgets(id) ON DELETE CASCADE,
    CONSTRAINT fk_budget_logs_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_budget_logs_budget_id ON budget_logs(budget_id);
CREATE INDEX idx_budget_logs_created_by ON budget_logs(created_by_user_id);