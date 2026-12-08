CREATE TABLE IF NOT EXISTS event_publication (
    id UUID NOT NULL PRIMARY KEY,
    listener_id VARCHAR(512) NOT NULL,
    event_type VARCHAR(512) NOT NULL,
    serialized_event TEXT NOT NULL,
    publication_date DATETIME(6) NOT NULL,
    completion_date DATETIME(6) NULL,
    status VARCHAR(32) NULL,
    completion_attempts INT NOT NULL DEFAULT 0,
    last_resubmission_date DATETIME(6) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_event_publication_serialized_event_hash ON event_publication(listener_id(255), event_type(255));
CREATE INDEX idx_event_publication_by_completion_date ON event_publication(completion_date);