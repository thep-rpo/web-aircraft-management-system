package com.uniwa.aircraft.demo.contract.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateContractRequest(
        @NotNull(message = "Το μοντέλο αεροσκάφους είναι υποχρεωτικό.")
        Long modelId,

        @NotNull(message = "Η ποσότητα είναι υποχρεωτική.")
        @Min(value = 1, message = "Η ποσότητα πρέπει να είναι τουλάχιστον 1.")
        @Max(value = 500, message = "Η ποσότητα δεν μπορεί να υπερβαίνει τα 500 αεροσκάφη.")
        Integer quantity,

        @NotNull(message = "Η προθεσμία παράδοσης είναι υποχρεωτική.")
        @Future(message = "Η προθεσμία παράδοσης πρέπει να είναι μελλοντική ημερομηνία.")
        LocalDate deliveryDeadline,

        // true = αποθήκευση ως ΠΡΟΣΧΕΔΙΟ χωρίς δέσμευση κονδυλίου
        Boolean draft,

        @Size(max = 255, message = "Οι σημειώσεις δεν μπορούν να υπερβαίνουν τους 255 χαρακτήρες.")
        String notes
) {
}
