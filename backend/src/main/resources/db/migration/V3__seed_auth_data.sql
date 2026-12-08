INSERT INTO roles (id, name, description) VALUES
    (1, 'SYSTEM_ADMIN', 'Administrator Συστήματος'),
    (2, 'PROCUREMENT_OFFICER', 'Αξιωματικός Προμηθειών'),
    (3, 'FLEET_ENGINEER', 'Μηχανικός Στόλου'),
    (4, 'SQUADRON_COMMANDER', 'Διοικητής Μοίρας');

-- BCrypt hash for: Admin123!
INSERT INTO users (username, password_hash, role_id, is_role_admin, is_system_admin, must_change_password) VALUES
    ('sysadmin', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 1, FALSE, TRUE, FALSE),
    ('admin_procurement', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 2, TRUE, FALSE, FALSE),
    ('admin_engineer', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 3, TRUE, FALSE, FALSE),
    ('admin_commander', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 4, TRUE, FALSE, FALSE);