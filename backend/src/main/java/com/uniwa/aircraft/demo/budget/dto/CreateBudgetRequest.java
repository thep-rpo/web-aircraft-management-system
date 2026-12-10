package com.uniwa.aircraft.demo.budget.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateBudgetRequest(
        @NotNull(message = "Το οικονομικό έτος είναι υποχρεωτικό.")
        @Min(value = 2000, message = "Το οικονομικό έτος πρέπει να είναι από 2000 και μετά.")
        @Max(value = 2100, message = "Το οικονομικό έτος δεν μπορεί να υπερβαίνει το 2100.")
        Integer fiscalYear,

        @NotNull(message = "Το αρχικό ποσό προϋπολογισμού είναι υποχρεωτικό.")
        @DecimalMin(value = "0.01", inclusive = true, message = "Το ποσό πρέπει να είναι μεγαλύτερο από 0.")
        @Digits(integer = 13, fraction = 2, message = "Μη έγκυρη μορφή ποσού (έως 13 ψηφία και 2 δεκαδικά).")
        BigDecimal initialAmount,

        LocalDate approvalDate,

        @Size(max = 255, message = "Οι σημειώσεις δεν μπορούν να υπερβαίνουν τους 255 χαρακτήρες.")
        String notes
) {
}