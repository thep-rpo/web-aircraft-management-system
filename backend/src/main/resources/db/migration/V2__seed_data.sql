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
  ('admin_commander',   '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 3,    TRUE,  FALSE, TRUE),
  ('officer_1',         '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 1,    FALSE, FALSE, FALSE),
  ('engineer_1',        '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 2,    FALSE, FALSE, FALSE),
  ('commander_1',       '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a', 3,    FALSE, FALSE, FALSE);