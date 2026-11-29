# API & Data Model — Σύστημα Διαχείρισης Προμηθειών & Στόλου Μαχητικών Αεροσκαφών

## 1. Αρχιτεκτονική & Σύμβαση Επικοινωνίας (3-Tier)
* **SPA Front-end (`frontend/`):** Επικοινωνεί αποκλειστικά μέσω REST/JSON με το Backend, εφαρμόζει client-side validation και προσαρμόζει τις οθόνες/ενέργειες στον ρόλο του συνδεδεμένου χρήστη.
* **RESTful Backend (`backend/`):** Οργανωμένο σε στρώματα (Controllers/Routes, DTOs & Validation, Service Layer με Dependency Injection, Repository/ORM Layer, Security/RBAC & Exception Handling).
* **Data & ORM Layer (`backend/` + RDBMS):** Οντότητες (entities), σχέσεις, migrations, περιορισμοί ακεραιότητας στη βάση και έλεγχος επιχειρησιακών κανόνων (ιδίως στο Service layer και όπου χρειάζεται σε επίπεδο βάσης/συναλλαγών).
* **Συμβάσεις API:** Μορφή `JSON`, τυποποιημένοι κωδικοί HTTP (`200`/`201` για επιτυχία, `400` για validation/business rule violation, `401` για μη αυθεντικοποιημένο αίτημα, `403` για ανεπαρκή δικαιώματα RBAC, `404` για μη εύρεση πόρου) και ενιαία δομή σφάλματος (`errorCode`, `message`, `details`).

---

## 2. Μοντέλο Δεδομένων (RDBMS / ORM Entities)

### 2.1 Χρήστες, Ρόλοι & Ασφάλεια (`users`, `roles`)
* **`roles`:**
  * `id` (PK), `code` (`PROCUREMENT_OFFICER`, `FLEET_ENGINEER`, `SQUADRON_COMMANDER`), `name`
* **`users`:**
  * `id` (PK), `username` (Unique, Not Null), `password_hash` (Not Null, ποτέ plain text)
  * `role_id` (FK -> `roles.id`, Not Null)
  * `is_role_admin` (Boolean, default `false`)
  * `is_system_admin` (Boolean, default `false`)
  * `failed_login_attempts` (Integer, default `0`), `locked_until` (Timestamp, nullable)
  * `created_at` (Timestamp)

### 2.2 Προϋπολογισμός & Συμβάσεις Προμηθειών (`budgets`, `budget_logs`, `aircraft_models`, `contracts`, `contract_deliveries`)
* **`budgets`:** `id` (PK), `fiscal_year` (Unique, Not Null), `initial_amount` (Decimal `> 0`, Not Null), `created_at`
* **`budget_logs`:** `id` (PK), `budget_id` (FK -> `budgets.id`), `action_type`, `amount_delta` (Decimal), `reference_id` (nullable), `created_by_user_id` (FK -> `users.id`), `created_at`
* **`aircraft_models`:** `id` (PK), `name` (Not Null), `manufacturer` (Not Null), `unit_cost` (Decimal `> 0`, Not Null), `aircraft_type`, `year`, `max_speed`, `crew_capacity`, `range_km`, `armament`, `is_active` (Boolean, default `true`)
* **`contracts`:** `id` (PK), `contract_code` (Unique), `model_id` (FK -> `aircraft_models.id`), `quantity` (Integer `> 0`), `delivered_quantity` (Integer, default `0`), `total_cost` (Decimal), `settlement_amount` (Decimal, nullable), `delivery_deadline` (Date), `status` (`DRAFT`, `ACTIVE_PENDING_DELIVERY`, `DELIVERED`, `CANCELED`), `created_at`
* **`contract_deliveries`:** `id` (PK), `contract_id` (FK -> `contracts.id`), `delivered_count` (Integer `> 0`), `delivered_at` (Date), `notes`

### 2.3 Στόλος, Συντήρηση & Αποστολές (`aircraft`, `maintenance_records`, `missions`, `mission_aircraft`)
* **`aircraft`:** `id` (PK), `serial_number` (Unique, Not Null), `model_id` (FK -> `aircraft_models.id`), `status` (`FLIGHT_READY`, `ON_MISSION`, `PRE_FLIGHT`, `INSPECTION`, `POST_FLIGHT`, `UNSCHEDULED_MAINTENANCE`), `total_flight_hours` (Decimal, default `0`), `inspection_threshold_hours` (Decimal), `maintenance_alert` (Boolean, default `false`), `entry_date` (Date)
* **`maintenance_records`:** `id` (PK), `aircraft_id` (FK -> `aircraft.id`), `maintenance_type` (`LIGHT`, `HEAVY`, `INSPECTION`, `REPAIR`), `performed_at` (Date/Timestamp), `description` (Text), `created_by_user_id` (FK -> `users.id`)
* **`missions`:** `id` (PK), `mission_code` (Unique), `mission_type`, `scheduled_date` (Date/Timestamp), `duration_hours` (Decimal `> 0`), `model_id` (FK -> `aircraft_models.id`), `required_aircraft_count` (Integer `> 0`), `status` (`SCHEDULED`, `ACTIVE`, `COMPLETED`, `CANCELED`)
* **`mission_aircraft`:** `id` (PK), `mission_id` (FK -> `missions.id`), `aircraft_id` (FK -> `aircraft.id`), `logged_flight_hours` (Decimal, nullable)

---

## 3. Ενδεικτικά REST Endpoints & Επιχειρησιακοί Κανόνες

### 3.1 Αυθεντικοποίηση & Διαχείριση Χρηστών (`US-AUTH-01` .. `US-AUTH-04`)
* `POST /api/auth/login` — Έλεγχος `username` / hash `password`, διαχείριση αποτυχημένων προσπαθειών/κλειδώματος (≥3 αποτυχημένες -> 15' lock), επιστροφή στοιχείων χρήστη/ρόλου/δικαιωμάτων.
* `POST /api/auth/logout` — Τερματισμός συνεδρίας/token.
* `POST /api/auth/change-password` — Αλλαγή/επαναφορά κωδικού με έλεγχο κανόνων ασφαλείας (≥8 λατινικοί χαρακτήρες, κεφαλαία, μικρά, ψηφία, σύμβολα).
* `POST /api/users` — Δημιουργία χρήστη:
  * Αν καλεί **System Admin** (`is_system_admin = true`): επιτρέπει επιλογή `role_id` και προαιρετικά `is_role_admin`.
  * Αν καλεί **Role Admin** (`is_role_admin = true`): επιβάλλει υποχρεωτικά `role_id = currentUser.role_id` και `is_role_admin = false`, `is_system_admin = false`.
  * Άλλοι χρήστες λαμβάνουν `403 Forbidden`.

### 3.2 Προϋπολογισμός & Συμβάσεις (`US-AP-01` .. `US-AP-10`)
* `POST /api/budgets` — Καταχώρηση προϋπολογισμού (`amount > 0`, έτος) & εγγραφή σε `budget_logs` (`PROCUREMENT_OFFICER`).
* `GET /api/budgets/current` — Επιστροφή αρχικού ποσού, δεσμευμένου/δαπανηθέντος ποσού και διαθέσιμου υπολοίπου (ή `0.00 €` αν δεν υπάρχει κονδύλι).
* `POST /api/contracts` — Έλεγχος διαθέσιμου υπολοίπου (εκτός αν αποθηκεύεται ως `DRAFT`), έλεγχος ημερομηνίας παράδοσης, δημιουργία σύμβασης & δέσμευση ποσού.
* `PATCH /api/contracts/{id}/deliveries` ή `PUT /api/contracts/{id}` — Καταγραφή παράδοσης / ενημέρωση κατάστασης σε `DELIVERED` όταν ολοκληρωθεί η ποσότητα· απαγόρευση αλλαγής αρχικών όρων αν έχει ήδη γίνει παράδοση.
* `POST /api/contracts/{id}/cancel` — Ακύρωση σύμβασης (`CANCELED` χωρίς διαγραφή) με καταχώρηση ποσού διευθέτησης και επιστροφή αδιάθετου κονδυλίου.
* `GET /api/models`, `POST /api/models`, `PUT /api/models/{id}`, `DELETE /api/models/{id}` — Διαχείριση καταλόγου με αναζήτηση/φιλτράρισμα και αποτροπή διαγραφής αν χρησιμοποιείται σε ενεργή σύμβαση.

### 3.3 Στόλος, Συντήρηση & Αποστολές (`US-MS-01` .. `US-MS-05`, `US-DM-01` .. `US-DM-05`)
* `POST /api/aircraft`, `GET /api/aircraft`, `PATCH /api/aircraft/{serialNumber}/status` — Ένταξη με μοναδικό serial number, προβολή/φιλτράρισμα και ενημέρωση status.
* `POST /api/aircraft/{serialNumber}/maintenance`, `GET /api/aircraft/{serialNumber}/maintenance` — Καταγραφή και προβολή ιστορικού συντήρησης· απαγόρευση βαριάς συντήρησης αν `status == ON_MISSION`.
* `POST /api/missions`, `POST /api/missions/{id}/assign-aircraft`, `POST /api/missions/{id}/flight-hours`, `POST /api/missions/{id}/cancel`, `GET /api/missions` — Προγραμματισμός (έλεγχος διαθεσιμότητας `FLIGHT_READY`), δέσμευση serial numbers με μετάβαση σε `ON_MISSION`, καταγραφή ωρών πτήσης (με έλεγχο `maintenance_alert`), ακύρωση (`CANCELED` & επαναφορά σε `FLIGHT_READY`) και αναζήτηση/φιλτράρισμα.

---

## 4. Σημειώσεις Εξέλιξης Σχήματος
* Το παρόν έγγραφο λειτουργεί ως ζωντανή τεχνική αναφορά και ενημερώνεται σταδιακά καθώς υλοποιούνται τα endpoints, οι οντότητες ORM και τα migrations σε κάθε Sprint.
