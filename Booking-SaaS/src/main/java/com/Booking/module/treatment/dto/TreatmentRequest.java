package com.Booking.module.treatment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TreatmentRequest {

    @NotBlank(message = "Clinic ID is required")
    private String clinicId;

    @NotBlank(message = "Treatment name is required")
    @Size(max = 100)
    private String name;

    @Size(max = 20)
    private String code;

    @Size(max = 500)
    private String description;

    @Size(max = 50)
    private String category;

    @PositiveOrZero(message = "Price must be non-negative")
    private BigDecimal defaultPrice;

    @PositiveOrZero(message = "Duration must be non-negative")
    private int defaultDurationMinutes;

    private boolean active = true;
    private String toothNumber;
    private boolean requiresLabWork = false;
}