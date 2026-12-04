# Sprints — Σύστημα Διαχείρισης Προμηθειών & Στόλου Μαχητικών Αεροσκαφών

## Γενικές Ρυθμίσεις Sprint
* **Διάρκεια Sprint:** 2 εβδομάδες (σταθερό timebox ανά sprint — τα sprints ορίζονται διαδοχικά ένα-ένα στην αρχή κάθε κύκλου)
* **Εργαλείο Παρακολούθησης:** Trello Board (*Sprint Backlog / To Do*, *In Progress*, *Review / Testing*, *Done*) συνδεδεμένο με branches & Pull Requests στο GitHub.
* **Κανόνας Ολοκλήρωσης:** Κάθε User Story περνάει σε `Done` μόνο όταν πληροί το **Definition of Done** του `PRODUCT_BACKLOG.md` (3-tier υλοποίηση + RBAC/business rules, Unit / API Integration με Testcontainers / E2E tests, PR + code review + merge στο `main`, ενημέρωση Trello & docs).

---

## Sprint 1

### Στοιχεία Sprint 1
* **Κατάσταση:** In Progress
* **Ημερομηνίες (Timebox):** 04/12/2026 – 18/12/2026
* **Εκτιμώμενη Χωρητικότητα Ομάδας:** 31 ώρες / 15 Story Points
* **Sprint Goal:** Παροχή ασφαλούς αυθεντικοποίησης/ελέγχου ρόλων (RBAC) και βασικής διαχείρισης προϋπολογισμού (καταχώρηση και προβολή διαθέσιμου κονδυλίου) σε λειτουργική 3-tier δομή (Spring Boot, React TypeScript, MariaDB) με αυτοματοποιημένα tests.

### Επιλεγμένα User Stories (Sprint Backlog)
| Story ID | Τίτλος User Story | Story Points | Κατάσταση |
| :--- | :--- | :---: | :---: |
| **US-AUTH-01** | Σύνδεση & Έλεγχος Πρόσβασης Βάσει Ρόλου (Login & RBAC) | 3 | To Do |
| **US-AUTH-02** | Αποσύνδεση & Λήξη Αδρανούς Συνεδρίας (Logout & Auto-Logout) | 2 | To Do |
| **US-AUTH-03** | Δημιουργία Νέου Χρήστη από Διαχειριστή Ρόλου | 2 | To Do |
| **US-AUTH-04** | Δημιουργία Χρήστη Οποιουδήποτε Ρόλου από Administrator | 3 | To Do |
| **US-AP-01** | Καταχώρηση Προϋπολογισμού | 3 | To Do |
| **US-AP-02** | Προβολή Προϋπολογισμού | 2 | To Do |

### Ανάλυση σε Τεχνικά Tasks (Εκτίμηση σε Ώρες)
*(Σημείωση: Τα μέλη της ομάδας αναλαμβάνουν αυτό-οργανωμένα τα tasks και ενημερώνουν καθημερινά την υπολειπόμενη προσπάθεια στο Trello.)*

| Task ID | Story ID | Περιγραφή Task | Υπεύθυνος | Εκτίμηση (ώρες) | Κατάσταση |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **T-101** | US-AUTH-01..04 | Σχήμα/migrations MariaDB & JPA entities χρηστών/ρόλων (`role_id`, `is_role_admin`, `is_system_admin`, lock/audit fields) + seed data | TBD | 3 | To Do |
| **T-102** | US-AUTH-01, 02 | Spring Boot endpoints login/logout/change-password, BCrypt hashing, lockout (≥3 προσπάθειες / 15') & JWT/session | TBD | 5 | To Do |
| **T-103** | US-AUTH-03, 04 | Spring Boot endpoint `POST /api/users` με έλεγχο RBAC (ίδιος ρόλος για Role Admin, όλοι οι ρόλοι για System Admin) | TBD | 4 | To Do |
| **T-104** | US-AUTH-01..04 | Οθόνες Login, αλλαγής κωδικού, διαχείρισης χρηστών, auto-logout & route guards στο React TypeScript | TBD | 5 | To Do |
| **T-105** | US-AP-01, 02 | JPA entities προϋπολογισμού & audit log, endpoints `POST`/`GET /api/budgets` (`BigDecimal`) και υπολογισμός υπολοίπου | TBD | 4 | To Do |
| **T-106** | US-AP-01, 02 | Φόρμα καταχώρησης και οθόνη προβολής προϋπολογισμού στο React TypeScript | TBD | 4 | To Do |
| **T-107** | US-AUTH-01..04, US-AP-01..02 | Unit tests (JUnit/Mockito), API integration tests (Testcontainers + MariaDB) & E2E tests (παράλληλα με κάθε PR) | TBD | 6 | To Do |

### Εμπόδια / Σημειώσεις Κατά την Εκτέλεση (Daily Scrum / Impediments)
* *Καταγράφονται εδώ τυχόν τεχνικά ή οργανωτικά εμπόδια που ανακύπτουν κατά τη διάρκεια του Sprint 1.*

### Sprint Review (Στο τέλος του Sprint 1)
* **Τι ολοκληρώθηκε (`Done`):** *Συμπληρώνεται στο Sprint Review με βάση το Definition of Done.*
* **Τι έμεινε εκτός / επιστρέφει στο Product Backlog:** *Συμπληρώνεται στο Sprint Review.*
* **Σχόλια / Feedback:** *Συμπληρώνεται μετά το demo.*

### Sprint Retrospective (Στο τέλος του Sprint 1)
* **Τι πήγε καλά:** *Συμπληρώνεται στη Retrospective.*
* **Τι μπορεί να βελτιωθεί:** *Συμπληρώνεται στη Retrospective.*
* **Δράση βελτίωσης για το Sprint 2:** *Συμπληρώνεται στη Retrospective.*
