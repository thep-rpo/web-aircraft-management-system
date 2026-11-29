# web-aircraft-management-system
# Σύστημα Διαχείρισης Προμηθειών & Στόλου Μαχητικών Αεροσκαφών

Εφαρμογή τριών επιπέδων (SPA Front-end, RESTful Backend με ORM και σχεσιακή βάση δεδομένων) σε μικρή κλίμακα, αναπτυγμένη με μεθοδολογία Scrum και ελεγχόμενη χρήση εργαλείων AI στο πλαίσιο του μαθήματος *Ειδικά Θέματα Τεχνολογίας Λογισμικού*.

## Αρχιτεκτονική Συστήματος (3-Tier)
* **SPA Front-end (`frontend/`):** Διεπαφή χρήστη, φόρμες, client-side validation και επικοινωνία αποκλειστικά με το REST API.
* **RESTful Backend (`backend/`):** Controllers, DTOs, validation, business rules, services (με Dependency Injection), authentication/authorization (RBAC) και error handling.
* **Data / ORM & Database (`backend/` + σχεσιακή DB):** Entities, repositories, migrations, queries μέσω ORM και περιορισμοί ακεραιότητας στη σχεσιακή βάση δεδομένων.

## Βασικοί Επιχειρησιακοί Κανόνες
1. **Έλεγχος Προϋπολογισμού:** Απαγόρευση υποβολής ή τροποποίησης σύμβασης αγοράς αν το κόστος υπερβαίνει το διαθέσιμο κονδύλι.
2. **Επιχειρησιακή Ετοιμότητα:** Δέσμευση για αποστολή μόνο αεροσκαφών σε κατάσταση `Flight Ready` (με αυτόματη μετάβαση σε `On Mission`).
3. **Προστασία Συντήρησης:** Απαγόρευση καταχώρησης βαριάς συντήρησης σε αεροσκάφος που βρίσκεται σε κατάσταση `On Mission`.

## Οδηγίες Εγκατάστασης & Εκτέλεσης
1. Κλωνοποιήστε το αποθετήριο:
   ```bash
   git clone <URL_TO_REPO>
   cd <REPO_FOLDER>
