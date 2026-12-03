# Sprints — Σύστημα Διαχείρισης Προμηθειών & Στόλου Μαχητικών Αεροσκαφών

## Γενικές Ρυθμίσεις Sprint
* **Διάρκεια Sprint:** [π.χ. 1 ή 2 εβδομάδες — σταθερή διάρκεια ανά sprint]
* **Εργαλείο Παρακολούθησης:** Trello Board (*To Do / Sprint Backlog*, *In Progress*, *Review / Testing*, *Done*) συνδεδεμένο με branches & Pull Requests στο GitHub.
* **Κανόνας Ολοκλήρωσης:** Κάθε User Story περνάει σε `Done` μόνο όταν πληροί το **Definition of Done** του `PRODUCT_BACKLOG.md` (3-tier υλοποίηση + RBAC/business rules, Unit / API Integration με Testcontainers / E2E tests, PR + code review + merge στο `main`, ενημέρωση Trello & docs).

---

## Sprint 1

### Στοιχεία Sprint 1
* **Κατάσταση:** Planned / In Progress
* **Ημερομηνίες (Timebox):** `[Ημερομηνία Έναρξης]` – `[Ημερομηνία Λήξης]`
* **Εκτιμώμενη Χωρητικότητα Ομάδας:** `[π.χ. X ώρες / Y Story Points]`
* **Sprint Goal:** Παροχή ασφαλούς αυθεντικοποίησης/ελέγχου ρόλων (RBAC) και βασικής διαχείρισης προϋπολογισμού (καταχώρηση και προβολή διαθέσιμου κονδυλίου) σε λειτουργική 3-tier δομή με αυτοματοποιημένα tests.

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
| Task ID | Story ID | Περιγραφή Task | Υπεύθυνος | Εκτίμηση (ώρες) | Κατάσταση |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **T-101** | US-AUTH-01..04 | Σχήμα/migrations πίνακα χρηστών & ρόλων (`Role_ID`, `Is_Role_Admin`, `Is_System_Admin`, lock/audit fields) | `[Όνομα]` | `[π.χ. 3]` | To Do |
| **T-102** | US-AUTH-01, 02 | Endpoints login/logout, password hashing, lockout (≥3 προσπάθειες / 15') & auto-logout | `[Όνομα]` | `[π.χ. 5]` | To Do |
| **T-103** | US-AUTH-03, 04 | Endpoints δημιουργίας χρήστη με έλεγχο RBAC (ίδιος ρόλος για Role Admin, όλοι οι ρόλοι για System Admin) | `[Όνομα]` | `[π.χ. 4]` | To Do |
| **T-104** | US-AUTH-01..04 | Οθόνες Login, αλλαγής κωδικού, διαχείρισης χρηστών & guards πλοήγησης στο SPA Front-end | `[Όνομα]` | `[π.χ. 5]` | To Do |
| **T-105** | US-AP-01, 02 | Οντότητες προϋπολογισμού & audit log, endpoints `POST`/`GET` προϋπολογισμού και έλεγχος υπολοίπου | `[Όνομα]` | `[π.χ. 4]` | To Do |
| **T-106** | US-AP-01, 02 | Φόρμα καταχώρησης και οθόνη προβολής προϋπολογισμού στο SPA Front-end | `[Όνομα]` | `[π.χ. 4]` | To Do |
| **T-107** | Sprint 1 | Unit tests, API integration tests (με Testcontainers) & E2E tests για τα stories του Sprint 1 | `[Όνομα]` | `[π.χ. 6]` | To Do |

### Εμπόδια / Σημειώσεις Κατά την Εκτέλεση (Daily / Impediments)
* [Καταγράφετε τυχόν τεχνικά ή οργανωτικά blockers που προκύπτουν κατά το Sprint.]

### Sprint Review (Στο τέλος του Sprint 1)
* **Τι ολοκληρώθηκε (`Done`):** [Λίστα stories που πέρασαν το DoD]
* **Τι έμεινε εκτός / μεταφέρεται:** [Αν έμεινε κάτι πίσω και γιατί]
* **Σχόλια / Feedback:** [Παρατηρήσεις από την επίδειξη του increment]

### Sprint Retrospective (Στο τέλος του Sprint 1)
* **Τι πήγε καλά:** [π.χ. Καλή οργάνωση στο GitHub/Trello, ξεκάθαρα acceptance criteria]
* **Τι μπορεί να βελτιωθεί:** [π.χ. Μικρότερα PRs, πιο έγκαιρη συγγραφή tests]
* **Δράση βελτίωσης για το επόμενο Sprint:** [1–2 συγκεκριμένες δράσεις]

---

## Sprint 2 (Πλάνο / Επόμενος Κύκλος)
* **Κατάσταση:** Draft
* **Στόχος Sprint:** Διαχείριση μοντέλων καταλόγου, συμβάσεων προμήθειας με έλεγχο προϋπολογισμού και βασική ροή στόλου/συντήρησης/αποστολών (με βάση τις προτεραιότητες του `PRODUCT_BACKLOG.md`).
