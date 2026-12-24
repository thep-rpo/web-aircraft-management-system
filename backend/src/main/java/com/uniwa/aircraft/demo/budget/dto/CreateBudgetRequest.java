package com.uniwa.aircraft.demo.budget.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Year;

public record CreateBudgetRequest(
        @NotNull(message = "Το οικονομικό έτος είναι υποχρεωτικό.")
        Integer fiscalYear,

        @NotNull(message = "Το αρχικό ποσό προϋπολογισμού είναι υποχρεωτικό.")
        @DecimalMin(value = "0.01", inclusive = true, message = "Το ποσό πρέπει να είναι μεγαλύτερο από 0.")
        @Digits(integer = 13, fraction = 2, message = "Μη έγκυρη μορφή ποσού (έως 13 ψηφία και 2 δεκαδικά).")
        BigDecimal initialAmount,

        LocalDate approvalDate,

        @Size(max = 255, message = "Οι σημειώσεις δεν μπορούν να υπερβαίνουν τους 255 χαρακτήρες.")
        String notes
) {
	@AssertTrue(message = "Το οικονομικό έτος πρέπει να βρίσκεται εντός +5 ή -5 ετών από το τρέχον έτος.")
	public boolean isFiscalYearValid() {
		if(fiscalYear == null) {
			return true;
		}
		int currentYear = Year.now().getValue();
		return fiscalYear >= (currentYear - 5) && fiscalYear <= (currentYear + 5);
	}
	
	@AssertTrue(message = "Η ημερομηνία έγκρισης πρέπει να ανήκει στο οικονομικό έτος ή στο προηγούμενο.")
	public boolean isApprovalDateValid() {
		if (approvalDate == null || fiscalYear == null) {
			return true;
		}
		int approvalYear = approvalDate.getYear();
		return approvalYear >= fiscalYear - 1 && approvalYear <= fiscalYear;
	}
}