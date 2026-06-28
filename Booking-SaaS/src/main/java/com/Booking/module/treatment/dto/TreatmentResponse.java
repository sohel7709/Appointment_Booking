package com.Booking.module.treatment.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class TreatmentResponse {

    private String id;
    private String clinicId;
    private String name;
    private String code;
    private String description;
    private String category;
    private BigDecimal defaultPrice;
    private int defaultDurationMinutes;
    private boolean active;
    private String toothNumber;
    private boolean requiresLabWork;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}