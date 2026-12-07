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
