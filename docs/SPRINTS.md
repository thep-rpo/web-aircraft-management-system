# Sprints — Σύστημα Διαχείρισης Προμηθειών & Στόλου Μαχητικών Αεροσκαφών

## Γενικές Ρυθμίσεις Sprint
- **Διάρκεια Sprint:** 2 εβδομάδες (σταθερό timebox ανά sprint — τα sprints ορίζονται διαδοχικά ένα-ένα στην αρχή κάθε κύκλου)
- **Εργαλείο Παρακολούθησης:** Trello Board (`Sprint Backlog / To Do`, `In Progress`, `Review / Testing`, `Done`) συνδεδεμένο με branches & Pull Requests στο GitHub.
- **Κανόνας Ολοκλήρωσης:** Κάθε User Story περνάει σε `Done` μόνο όταν πληροί το Definition of Done του `PRODUCT_BACKLOG.md` (3-tier υλοποίηση + RBAC/business rules, Unit / API Integration με Testcontainers / E2E tests, PR + code review + merge στο `main`, ενημέρωση Trello & docs).

---

## Sprint 1

### Στοιχεία Sprint 1
- **Κατάσταση:** In Progress
- **Ημερομηνίες (Timebox):** 04/12/2026 – 18/12/2026
- **Εκτιμώμενη Χωρητικότητα Ομάδας:** 45 ώρες (5 μέλη × 9 ώρες / 3 tasks ανά μέλος) / 18 Story Points
- **Sprint Goal:** Παροχή ασφαλούς αυθεντικοποίησης/ελέγχου ρόλων (RBAC) και βασικής διαχείρισης προϋπολογισμού (καταχώρηση και προβολή διαθέσιμου κονδυλίου) σε λειτουργική 3-tier δομή (Spring Boot, React TypeScript, MariaDB) με αυτοματοποιημένα tests.

### Επιλεγμένα User Stories (Sprint Backlog)

| Story ID | Τίτλος User Story | Story Points | Κατάσταση |
| :--- | :--- | :---: | :---: |
| US-AUTH-01 | Σύνδεση & Έλεγχος Πρόσβασης Βάσει Ρόλου (Login & RBAC) | 5 | To Do |
| US-AUTH-02 | Αποσύνδεση & Λήξη Αδρανούς Συνεδρίας (Logout & Auto-Logout) | 2 | To Do |
| US-AUTH-03 | Δημιουργία Νέου Χρήστη από Διαχειριστή Ρόλου | 2 | To Do |
| US-AUTH-04 | Δημιουργία Χρήστη Οποιουδήποτε Ρόλου από Administrator | 3 | To Do |
| US-AP-01 | Καταχώρηση Προϋπολογισμού | 3 | To Do |
| US-AP-02 | Προβολή Προϋπολογισμού | 3 | To Do |

### Ανάλυση σε Τεχνικά Tasks (Εκτίμηση σε Ώρες)
*(Σημείωση: Τα μέλη της ομάδας αναλαμβάνουν αυτό-οργανωμένα τα tasks —3 tasks / 9 ώρες ανά μέλος— και ενημερώνουν καθημερινά την υπολειπόμενη προσπάθεια στο Trello.)*

| Task ID | Story ID | Περιγραφή Task | Υπεύθυνος | Εκτίμηση (ώρες) | Κατάσταση |
| :--- | :--- | :--- | :---: | :---: | :---: |
| T-101 | US-AUTH-01..04 | **DB & JPA (Auth):** Flyway migrations & JPA entities για `users` και `roles` (`is_role_admin`, `is_system_admin`, lock/audit fields) + seed data αρχικού System Admin | Ιωάννης Σουμπάκης | 3 | To Do |
| T-102 | US-AUTH-01 | **Backend Login & JWT:** Security config, `POST /api/auth/login` με BCrypt verification και έκδοση JWT token με role claims | Ιωάννης Σουμπάκης | 3 | To Do |
| T-103 | US-AUTH-01 | **Backend Lockout & Password:** Μηχανισμός κλειδώματος λογαριασμού (≥3 αποτυχημένες προσπάθειες / 15') & endpoint `POST /api/auth/change-password` | Αντώνιος Κωτσής | 3 | To Do |
| T-104 | US-AUTH-02 | **Backend Logout & Session:** Endpoint `POST /api/auth/logout` (token invalidation/blacklist) & έλεγχος λήξης αδρανούς συνεδρίας | Αντώνιος Κωτσής | 3 | To Do |
| T-105 | US-AUTH-03, 04 | **Backend User Creation & RBAC:** Endpoints `POST /api/users` & `GET /api/users` με validation και RBAC κανόνες (Role Admin vs System Admin) | Βασίλειος Πετρόπουλος | 3 | To Do |
| T-106 | US-AUTH-01 | **Frontend Auth Core & Login:** Axios interceptors (JWT), AuthContext/Store, Route Guards ανά ρόλο και οθόνη Login | Ιωάννης Σουμπάκης | 3 | To Do |
| T-107 | US-AUTH-01, 02 | **Frontend Change Password & Auto-Logout:** Φόρμα αλλαγής κωδικού (υποχρεωτική ή από προφίλ) + idle timer για αυτόματο logout & κουμπί αποσύνδεσης | Αντώνιος Κωτσής | 3 | To Do |
| T-108 | US-AUTH-03, 04 | **Frontend User Management:** Οθόνη λίστας χρηστών και φόρμα δημιουργίας χρήστη (δυναμικό dropdown ρόλων ανάλογα αν είναι Role ή System Admin) | Βασίλειος Πετρόπουλος | 3 | To Do |
| T-109 | US-AP-01, 02 | **DB & JPA (Budgets):** Flyway migrations & JPA entities για `budgets` (`BigDecimal`) και `budget_audit_logs` + Repositories | Νικόλαος Βλάχος | 3 | To Do |
| T-110 | US-AP-01 | **Backend Create Budget:** Endpoint `POST /api/budgets` με validation (μη αρνητικά ποσά, έτος/περίοδος), RBAC έλεγχο και καταγραφή στο audit log | Νικόλαος Βλάχος | 3 | To Do |
| T-111 | US-AP-02 | **Backend View & Balance Calculation:** Endpoint `GET /api/budgets` με υπολογισμό διαθέσιμου/δεσμευμένου υπολοίπου (`BigDecimal`) και ιστορικού μεταβολών | Κωνσταντίνος Βουγιουκλάκης | 3 | To Do |
| T-112 | US-AP-01 | **Frontend Create Budget:** Φόρμα καταχώρησης νέου προϋπολογισμού στο React TypeScript με client-side validation και error handling | Νικόλαος Βλάχος | 3 | To Do |
| T-113 | US-AP-02 | **Frontend View Budget:** Οθόνη προβολής προϋπολογισμού (κάρτες συνολικού/διαθέσιμου υπολοίπου + πίνακας ιστορικού/audit log) | Κωνσταντίνος Βουγιουκλάκης | 3 | To Do |
| T-114 | US-AUTH-01..04 | **Integration & E2E Tests (Auth):** Testcontainers + MariaDB integration tests για login lockout, RBAC δημιουργίας χρηστών & βασικό E2E flow | Βασίλειος Πετρόπουλος | 3 | To Do |
| T-115 | US-AP-01, 02 | **Integration & E2E Tests (Budgets):** Testcontainers + MariaDB integration tests για υπολογισμό υπολοίπου (`BigDecimal`), audit log & E2E ροή προϋπολογισμού | Κωνσταντίνος Βουγιουκλάκης | 3 | To Do |

### Εμπόδια / Σημειώσεις Κατά την Εκτέλεση (Daily Scrum / Impediments)
- Καταγράφονται εδώ τυχόν τεχνικά ή οργανωτικά εμπόδια που ανακύπτουν κατά τη διάρκεια του Sprint 1.

### Sprint Review (Στο τέλος του Sprint 1)
- **Τι ολοκληρώθηκε (Done):** Συμπληρώνεται στο Sprint Review με βάση το Definition of Done.
- **Τι έμεινε εκτός / επιστρέφει στο Product Backlog:** Συμπληρώνεται στο Sprint Review.
- **Σχόλια / Feedback:** Συμπληρώνεται μετά το demo.

### Sprint Retrospective (Στο τέλος του Sprint 1)
- **Τι πήγε καλά:** Συμπληρώνεται στη Retrospective.
- **Τι μπορεί να βελτιωθεί:** Συμπληρώνεται στη Retrospective.
- **Δράση βελτίωσης για το Sprint 2:** Συμπληρώνεται στη Retrospective.

---

## Sprint 2

### Στοιχεία Sprint 2
- **Κατάσταση:** Planned
- **Ημερομηνίες (Timebox):** 19/12/2026 – 02/01/2027 (15 ημέρες)
- **Εκτιμώμενη Χωρητικότητα Ομάδας:** 45 ώρες (5 μέλη × 9 ώρες / 3 tasks ανά μέλος) / 28 Story Points
- **Sprint Goal:** Ολοκλήρωση της διαχείρισης καταλόγου μοντέλων αεροσκαφών, του πλήρους κύκλου ζωής συμβάσεων προμήθειας (με αυτόματη δέσμευση/αποδέσμευση κονδυλίων στον προϋπολογισμό) και της ένταξης/παρακολούθησης ετοιμότητας των μαχητικών αεροσκαφών στον στόλο.

### Επιλεγμένα User Stories (Sprint Backlog)

| Story ID | Τίτλος User Story | Story Points | Κατάσταση |
| :--- | :--- | :---: | :---: |
| US-AP-07 | Προσθήκη Νέου Μοντέλου Αεροσκάφους στον Κατάλογο | 3 | To Do |
| US-AP-08 | Προβολή Καταλόγου & Αναζήτηση Μοντέλου | 2 | To Do |
| US-AP-09 | Τροποποίηση Στοιχείων Μοντέλου από τον Κατάλογο | 2 | To Do |
| US-AP-10 | Διαγραφή Μοντέλου από τον Κατάλογο | 2 | To Do |
| US-AP-03 | Καταχώρηση Νέας Σύμβασης / Παραγγελίας | 5 | To Do |
| US-AP-04 | Τροποποίηση Σύμβασης & Καταγραφή Παράδοσης | 3 | To Do |
| US-AP-05 | Ακύρωση Σύμβασης | 3 | To Do |
| US-AP-06 | Προβολή Σύμβασης | 2 | To Do |
| US-MS-01 | Ένταξη Αεροσκάφους στον Στόλο | 3 | To Do |
| US-MS-02 | Ενημέρωση Κατάστασης Αεροσκάφους (Status Update) | 3 | To Do |
| US-MS-05 | Προβολή Μαχητικών Αεροσκαφών | 2 | To Do |

### Ανάλυση σε Τεχνικά Tasks (Αυτό-οργάνωση Ομάδας — με Ρητές Εξαρτήσεις)
*(Τα μέλη επιλέγουν αυτό-οργανωμένα τα tasks στο Sprint Planning / Trello —3 tasks / 9 ώρες ανά μέλος— και ανοίγουν ξεχωριστό branch & Pull Request ανά task/story με τουλάχιστον 1 code review πριν το merge στο `main`.)*

| Task ID | Story ID | Περιγραφή Task & Completion Criteria | Εξαρτήσεις (Τι ακριβώς χρειάζεται) | Υπεύθυνος | Εκτίμηση (ώρες) | Κατάσταση |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| T-201 | US-AP-07..10 | **DB & JPA (Aircraft Catalog):** Flyway migration (`V8`) & JPA entity/repository για `aircraft_models` (`BigDecimal` κόστος, τεχνικά χαρακτηριστικά) + seed βασικών μοντέλων. *Criteria:* Migration τρέχει καθαρά σε κενή MariaDB. | **Καμία** (απλώς ακολουθεί το `V7__create_user_sessions` που υπάρχει ήδη στο `main`). | Βασίλειος Πετρόπουλος | 3 | TBD |
| T-202 | US-AP-07..10 | **Backend Aircraft Catalog CRUD:** Service + Controller + DTOs (`POST / GET / PUT / DELETE /api/models`), validation, RBAC (`PROCUREMENT_OFFICER`) & `409 Conflict` αν συνδέεται με ενεργή σύμβαση. *Criteria:* Unit tests service & σωστά HTTP status codes. | **T-201** (`AircraftModel` entity & `AircraftModelRepository`). **T-204** (`ContractRepository` για το `DELETE` check ενεργής σύμβασης — το υπόλοιπο CRUD υλοποιείται ανεξάρτητα). | Βασίλειος Πετρόπουλος | 3 | TBD |
| T-203 | US-AP-07..10 | **Frontend Aircraft Catalog UI:** `AircraftCatalogPage.tsx` με αναζήτηση/φίλτρα, modals δημιουργίας, επεξεργασίας & διαγραφής, client-side validation και μηνύματα σφάλματος/επιτυχίας. *Criteria:* Σύνδεση με πραγματικό API. | **T-202** (endpoint URLs & Request/Response DTOs για `/api/models`). Το UI φτιάχνεται παράλληλα μόλις συμφωνηθούν τα πεδία JSON. | Βασίλειος Πετρόπουλος | 3 | TBD |
| T-204 | US-AP-03..06 | **DB & JPA (Contracts):** Flyway migration (`V9`) & JPA entities/repositories για `contracts` (`DRAFT`, `ACTIVE_DELIVERY`, `DELIVERED`, `CANCELED`) & `contract_deliveries`. *Criteria:* FK constraints προς `aircraft_models` & καθαρό migration. | **T-201** (πίνακας `aircraft_models` & primary key `id` για το Foreign Key). | Νικόλαος Βλάχος | 3 | TBD |
| T-205 | US-AP-03 | **Backend Create Contract & Budget Lock:** `POST /api/contracts` με έλεγχο επάρκειας budget (Business Rule #1), μελλοντική ημερομηνία, `DRAFT`/`ACTIVE_DELIVERY` & εγγραφή στο `budget_logs`. *Criteria:* Unit tests business rule #1. | **T-204** (`Contract` entity & `ContractRepository`). **T-201** (`AircraftModelRepository` για ανάκτηση τιμής μονάδας). **Sprint 1 (`BudgetService` & `budget_logs`)** για έλεγχο διαθέσιμου υπολοίπου & δέσμευση ποσού. | Νικόλαος Βλάχος | 3 | TBD |
| T-206 | US-AP-03 | **Frontend Create Contract:** Φόρμα καταχώρησης σύμβασης (μοντέλο, ποσότητα, υπολογισμός κόστους έναντι budget, αποθήκευση προσχεδίου ή υποβολή). *Criteria:* Client-side validation & εμφάνιση σφάλματος υπέρβασης budget. | **T-205** (`POST /api/contracts` DTO contract). **T-202** (`GET /api/models` για dropdown μοντέλων & τιμής). **Sprint 1 (`GET /api/budgets`)** για εμφάνιση διαθέσιμου υπολοίπου. | Νικόλαος Βλάχος | 3 | TBD |
| T-207 | US-AP-04..06 | **Backend Contract Lifecycle:** `GET /api/contracts`, `PUT /api/contracts/{id}` (μπλοκάρισμα αν `deliveredQty > 0`), `POST /api/contracts/{id}/deliveries` (μετάβαση σε `DELIVERED`) & `POST /api/contracts/{id}/cancel` (επιστροφή υπολοίπου στο budget & `budget_logs`). *Criteria:* Unit tests state transitions. | **T-204** (`Contract` & `ContractDelivery` entities/repositories). **T-205** (κοινή λογική/DTOs σύμβασης & validation κανόνων). **Sprint 1 (`BudgetService` & `budget_logs`)** για επιστροφή αδιάθετου κονδυλίου σε ακύρωση. | Ιωάννης Σουμπάκης | 3 | TBD |
| T-208 | US-AP-04..06 | **Frontend Contracts Management UI:** Οθόνη λίστας/λεπτομερειών συμβάσεων ανά status, modals παράδοσης, επεξεργασίας και ακύρωσης με ποσό διευθέτησης. *Criteria:* Αντιστοίχιση σε US-AP-04..06 & error handling. | **T-207** (endpoints `GET`, `PUT`, `deliveries`, `cancel` & αντίστοιχα DTOs). **T-206** (προαιρετικά κοινή σελίδα/πλοήγηση συμβάσεων). | Ιωάννης Σουμπάκης | 3 | TBD |
| T-209 | US-AP-03..10 | **Integration & E2E Tests (Catalog & Contracts):** Testcontainers (`mariadb:12.3`) API integration tests για budget limit, δέσμευση/αποδέσμευση κονδυλίων σε ακύρωση, προστασία διαγραφής μοντέλου & E2E flow συμβάσεων με πραγματικό backend (χωρίς API mocks). *Criteria:* 100% green στο CI/τοπικά. | **T-202, T-203, T-205, T-206, T-207, T-208** (ολοκληρωμένα endpoints & οθόνες στον κώδικα, ώστε να τρέξουν με πραγματικό backend & Testcontainers). | Ιωάννης Σουμπάκης | 3 | TBD |
| T-210 | US-MS-01, 02, 05 | **DB & JPA (Aircraft Fleet):** Flyway migration (`V10`) & JPA entity/repository για `aircraft_fleet` (`serial_number` UNIQUE, `model_id` FK, `status` enum, `total_flight_hours`, ημερομηνία ένταξης). *Criteria:* Καθαρό migration σε MariaDB. | **T-201** (πίνακας `aircraft_models` & primary key `id` για το Foreign Key `model_id`). | Κωνσταντίνος Βουγιουκλάκης | 3 | TBD |
| T-211 | US-MS-01 | **Backend Fleet Induction:** `POST /api/fleet` με RBAC (`FLEET_ENGINEER`), έλεγχο μοναδικότητας Serial Number (`409 Conflict`) & σύνδεση με μοντέλο. *Criteria:* Unit tests validation & RBAC. | **T-210** (`AircraftFleet` entity & repository). **T-201** (`AircraftModelRepository` για έλεγχο ύπαρξης `modelId`). | Κωνσταντίνος Βουγιουκλάκης | 3 | TBD |
| T-212 | US-MS-01 | **Frontend Fleet Induction:** Φόρμα ένταξης νέου μαχητικού στον στόλο (μοντέλο, Serial Number, αρχική κατάσταση, χειρισμός διπλοεγγραφής). *Criteria:* Σύνδεση με API & clear error feedback. | **T-211** (`POST /api/fleet` DTO contract). **T-202** (`GET /api/models` για επιλογή μοντέλου από λίστα). | Κωνσταντίνος Βουγιουκλάκης | 3 | TBD |
| T-213 | US-MS-02, 05 | **Backend Fleet View & Status Update:** `GET /api/fleet` (φίλτρα status, μοντέλο, serial number) & `PATCH /api/fleet/{serialNumber}/status`. *Criteria:* Unit tests status transition & DTO validation. | **T-210** (`AircraftFleet` entity, `status` enum & repository queries). | Αντώνιος Κωτσής | 3 | TBD |
| T-214 | US-MS-02, 05 | **Frontend Fleet Overview & Status UI:** Πίνακας επισκόπησης στόλου με φίλτρα, badges ετοιμότητας και ενημέρωση status από Μηχανικό Στόλου. *Criteria:* Πλήρης ροή US-MS-02 & US-MS-05. | **T-213** (`GET /api/fleet` & `PATCH /api/fleet/{serialNumber}/status` DTO contracts). | Αντώνιος Κωτσής | 3 | TBD |
| T-215 | US-MS-01, 02, 05 | **Integration & E2E Tests (Fleet):** Testcontainers (`mariadb:12.3`) API integration tests για μοναδικότητα Serial Number, αλλαγή status, RBAC & E2E ροή ένταξης και προβολής στόλου με πραγματικό backend (χωρίς API mocks). *Criteria:* 100% green στο CI/τοπικά. | **T-211, T-212, T-213, T-214** (ολοκληρωμένα endpoints & οθόνες στόλου, ώστε να τρέξουν με πραγματικό backend & Testcontainers). | Αντώνιος Κωτσής | 3 | TBD |

### Σειρά Εκτέλεσης για Ελάχιστο Μπλοκάρισμα
1. **Κύμα 1 (Πρώτα merges στο `main`):** `T-201` (πρέπει να μπει πρώτο από όλα), μετά παράλληλα `T-204` και `T-210`.
2. **Κύμα 2 (Παράλληλη ανάπτυξη):** `T-202`, `T-205`, `T-207`, `T-211`, `T-213` (Backend) και παράλληλα `T-203`, `T-206`, `T-208`, `T-212`, `T-214` (Frontend με συμφωνημένα DTOs).
3. **Κύμα 3 (Επαλήθευση):** `T-209` και `T-215` (Integration & E2E tests με Testcontainers).

### Εμπόδια / Σημειώσεις Κατά την Εκτέλεση (Daily Scrum / Impediments)
- **Συντονισμός Migrations (Flyway):** `V8` (`aircraft_models`), `V9` (`contracts`, `contract_deliveries`), `V10` (`aircraft_fleet`) — με βάση το ότι το `V7__create_user_sessions` είναι ήδη στο `main`.
- **Αποτίμηση Scope:** Το Sprint 2 περιλαμβάνει 28 Story Points (έναντι 18 στο Sprint 1). Στο μέσο του Sprint θα επανεκτιμηθεί αν το πακέτο `US-MS-01, 02, 05` προλαβαίνει να κλείσει εντός timebox.
