# API & Data Model — Σύστημα Διαχείρισης Προμηθειών & Στόλου Μαχητικών Αεροσκαφών

## 1. Αρχιτεκτονική & Σύμβαση Επικοινωνίας (3-Tier)
* **SPA Front-end (`frontend/` — React + TypeScript):** Επικοινωνεί αποκλειστικά μέσω REST/JSON με το Backend, εφαρμόζει client-side validation και προσαρμόζει τις οθόνες/ενέργειες στον ρόλο του συνδεδεμένου χρήστη.
* **RESTful Backend (`backend/` — Spring Boot):** Οργανωμένο σε στρώματα (`controller`, `dto`, `service` με Dependency Injection, `repository` με Spring Data JPA / Hibernate, `security` για RBAC και `@RestControllerAdvice` για κεντρικό χειρισμό σφαλμάτων).
* **Data & ORM Layer (`backend/` + MariaDB):** JPA entities, σχέσεις, migrations (Flyway/Liquibase), περιορισμοί ακεραιότητας στη βάση και έλεγχος επιχειρησιακών κανόνων στο Service layer.
* **Συμβάσεις API:** Μορφή `JSON`, τυποποιημένοι κωδικοί HTTP (`200`/`201` για επιτυχία, `400` για validation/business rule violation, `401` για μη αυθεντικοποιημένο αίτημα, `403` για ανεπαρκή δικαιώματα RBAC, `404` για μη εύρεση πόρου) και ενιαία δομή σφάλματος (`errorCode`, `message`, `details`).

---

## 2. Μοντέλο Δεδομένων (MariaDB / JPA Entities)

### 2.1 Χρήστες, Ρόλοι & Ασφάλεια (`roles`, `users`)
* **`roles`:**
  * `id` (`BIGINT` PK, Auto Increment)
  * `code` (`VARCHAR(50)`, Unique, Not Null: `PROCUREMENT_OFFICER`, `FLEET_ENGINEER`, `SQUADRON_COMMANDER`)
  * `name` (`VARCHAR(100)`, Not Null)
* **`users`:**
  * `id` (`BIGINT` PK, Auto Increment)
  * `username` (`VARCHAR(50)`, Unique, Not Null)
  * `password_hash` (`VARCHAR(255)`, Not Null — αποθήκευση αποκλειστικά μέσω BCrypt)
  * `role_id` (`BIGINT` FK -> `roles.id`, **Nullable** — `Not Null` για όλους τους χρήστες/Role Admins των 3 ρόλων, `NULL` όταν `is_system_admin = true`)
  * `is_role_admin` (`BOOLEAN`, Not Null, default `false`)
  * `is_system_admin` (`BOOLEAN`, Not Null, default `false`)
  * `failed_login_attempts` (`INT`, Not Null, default `0`)
  * `locked_until` (`DATETIME`, Nullable)
  * `created_at` (`DATETIME`, Not Null)

### 2.2 Προϋπολογισμός & Συμβάσεις Προμηθειών (`budgets`, `budget_logs`, `aircraft_models`, `contracts`, `contract_deliveries`)
* **`budgets`:** `id` (`BIGINT` PK), `fiscal_year` (`INT`, Unique, Not Null), `initial_amount` (`DECIMAL(15,2) > 0`, Not Null), `created_at` (`DATETIME`)
* **`budget_logs`:** `id` (`BIGINT` PK), `budget_id` (`BIGINT` FK -> `budgets.id`), `action_type` (`VARCHAR(50)`), `amount_delta` (`DECIMAL(15,2)`), `reference_id` (`BIGINT`, Nullable), `created_by_user_id` (`BIGINT` FK -> `users.id`), `created_at` (`DATETIME`)
* **`aircraft_models`:** `id` (`BIGINT` PK), `name` (`VARCHAR(100)`, Not Null), `manufacturer` (`VARCHAR(100)`, Not Null), `unit_cost` (`DECIMAL(15,2) > 0`, Not Null), `aircraft_type` (`VARCHAR(50)`), `year` (`INT`), `max_speed` (`INT`), `crew_capacity` (`INT`), `range_km` (`INT`), `armament` (`TEXT`), `is_active` (`BOOLEAN`, default `true`)
* **`contracts`:** `id` (`BIGINT` PK), `contract_code` (`VARCHAR(50)`, Unique), `model_id` (`BIGINT` FK -> `aircraft_models.id`), `quantity` (`INT > 0`), `delivered_quantity` (`INT`, default `0`), `total_cost` (`DECIMAL(15,2)`), `settlement_amount` (`DECIMAL(15,2)`, Nullable), `delivery_deadline` (`DATE`), `status` (`VARCHAR(40)`: `DRAFT`, `ACTIVE_PENDING_DELIVERY`, `DELIVERED`, `CANCELED`), `created_at` (`DATETIME`)
* **`contract_deliveries`:** `id` (`BIGINT` PK), `contract_id` (`BIGINT` FK -> `contracts.id`), `delivered_count` (`INT > 0`), `delivered_at` (`DATE`), `notes` (`TEXT`)

### 2.3 Στόλος, Συντήρηση & Αποστολές (`aircraft`, `maintenance_records`, `missions`, `mission_aircraft`)
* **`aircraft`:** `id` (`BIGINT` PK), `serial_number` (`VARCHAR(50)`, Unique, Not Null), `model_id` (`BIGINT` FK -> `aircraft_models.id`), `status` (`VARCHAR(40)`: `FLIGHT_READY`, `ON_MISSION`, `PRE_FLIGHT`, `INSPECTION`, `POST_FLIGHT`, `UNSCHEDULED_MAINTENANCE`), `total_flight_hours` (`DECIMAL(8,2)`, default `0.00`), `inspection_threshold_hours` (`DECIMAL(8,2)`), `maintenance_alert` (`BOOLEAN`, default `false`), `entry_date` (`DATE`)
* **`maintenance_records`:** `id` (`BIGINT` PK), `aircraft_id` (`BIGINT` FK -> `aircraft.id`), `maintenance_type` (`VARCHAR(30)`: `LIGHT`, `HEAVY`, `INSPECTION`, `REPAIR`), `performed_at` (`DATETIME`), `description` (`TEXT`), `created_by_user_id` (`BIGINT` FK -> `users.id`)
* **`missions`:** `id` (`BIGINT` PK), `mission_code` (`VARCHAR(50)`, Unique), `mission_type` (`VARCHAR(50)`), `scheduled_date` (`DATETIME`), `duration_hours` (`DECIMAL(6,2) > 0`), `model_id` (`BIGINT` FK -> `aircraft_models.id`), `required_aircraft_count` (`INT > 0`), `status` (`VARCHAR(30)`: `SCHEDULED`, `ACTIVE`, `COMPLETED`, `CANCELED`)
* **`mission_aircraft`:** `id` (`BIGINT` PK), `mission_id` (`BIGINT` FK -> `missions.id`), `aircraft_id` (`BIGINT` FK -> `aircraft.id`), `logged_flight_hours` (`DECIMAL(6,2)`, Nullable)

---

## 3. REST Endpoints & Επιχειρησιακοί Κανόνες

### 3.1 Αυθεντικοποίηση & Διαχείριση Χρηστών (`US-AUTH-01` .. `US-AUTH-04`)
* `POST /api/auth/login` — Έλεγχος `username` / BCrypt `password`, διαχείριση αποτυχημένων προσπαθειών/κλειδώματος (≥3 αποτυχημένες -> 15' lock), επιστροφή στοιχείων χρήστη/ρόλου/δικαιωμάτων.
* `POST /api/auth/logout` — Τερματισμός συνεδρίας/token.
* `POST /api/auth/change-password` — Αλλαγή/επαναφορά κωδικού με έλεγχο κανόνων ασφαλείας (≥8 λατινικοί χαρακτήρες, κεφαλαία, μικρά, ψηφία, σύμβολα).
* `POST /api/users` — Δημιουργία χρήστη:
  * Αν καλεί **System Admin** (`is_system_admin = true`): επιτρέπει επιλογή `roleId` από τους 3 ρόλους και προαιρετικά `isRoleAdmin`.
  * Αν καλεί **Role Admin** (`is_role_admin = true`): επιβάλλει υποχρεωτικά `roleId = currentUser.roleId` και `isRoleAdmin = false`, `isSystemAdmin = false`.
  * Άλλοι χρήστες λαμβάνουν `403 Forbidden`.

### 3.2 Προϋπολογισμός & Συμβάσεις (`US-AP-01` .. `US-AP-10`)
* `POST /api/budgets` — Καταχώρηση προϋπολογισμού (`amount > 0`, έτος) & εγγραφή σε `budget_logs` (`PROCUREMENT_OFFICER`).
* `GET /api/budgets/current` — Επιστροφή αρχικού ποσού, δεσμευμένου/δαπανηθέντος ποσού και διαθέσιμου υπολοίπου (ή `0.00 €` αν δεν υπάρχει κονδύλι).
* `POST /api/contracts` — Έλεγχος διαθέσιμου υπολοίπου (εκτός αν αποθηκεύεται ως `DRAFT`), έλεγχος ημερομηνίας παράδοσης, δημιουργία σύμβασης & δέσμευση ποσού.
* `PATCH /api/contracts/{id}/deliveries` & `PUT /api/contracts/{id}` — Καταγραφή παράδοσης / ενημέρωση κατάστασης σε `DELIVERED` όταν ολοκληρωθεί η ποσότητα· απαγόρευση αλλαγής αρχικών όρων αν έχει ήδη γίνει παράδοση.
* `POST /api/contracts/{id}/cancel` — Ακύρωση σύμβασης (`CANCELED` χωρίς διαγραφή) με καταχώρηση ποσού διευθέτησης και επιστροφή αδιάθετου κονδυλίου.
* `GET /api/models`, `POST /api/models`, `PUT /api/models/{id}`, `DELETE /api/models/{id}` — Διαχείριση καταλόγου με αναζήτηση/φιλτράρισμα και αποτροπή διαγραφής αν χρησιμοποιείται σε ενεργή σύμβαση.

### 3.3 Στόλος, Συντήρηση & Αποστολές (`US-MS-01` .. `US-MS-05`, `US-DM-01` .. `US-DM-05`)
* `POST /api/aircraft`, `GET /api/aircraft`, `PATCH /api/aircraft/{serialNumber}/status` — Ένταξη με μοναδικό serial number, προβολή/φιλτράρισμα και ενημέρωση status.
* `POST /api/aircraft/{serialNumber}/maintenance`, `GET /api/aircraft/{serialNumber}/maintenance` — Καταγραφή και προβολή ιστορικού συντήρησης· απαγόρευση βαριάς συντήρησης αν `status == ON_MISSION`.
* `POST /api/missions`, `POST /api/missions/{id}/assign-aircraft`, `POST /api/missions/{id}/flight-hours`, `POST /api/missions/{id}/cancel`, `GET /api/missions` — Προγραμματισμός (έλεγχος διαθεσιμότητας `FLIGHT_READY`), δέσμευση serial numbers με μετάβαση σε `ON_MISSION`, καταγραφή ωρών πτήσης (με έλεγχο `maintenance_alert`), ακύρωση (`CANCELED` & επαναφορά σε `FLIGHT_READY`) και αναζήτηση/φιλτράρισμα.

---

## 4. Σημειώσεις Εξέλιξης Σχήματος
* Το παρόν έγγραφο λειτουργεί ως ζωντανή τεχνική αναφορά και ενημερώνεται σταδιακά καθώς υλοποιούνται τα endpoints, οι οντότητες JPA και τα migrations σε κάθε Sprint.
