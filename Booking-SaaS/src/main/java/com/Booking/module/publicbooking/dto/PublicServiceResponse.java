package com.Booking.module.publicbooking.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Public-facing service response.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Public service response")
public class PublicServiceResponse {

    @Schema(description = "Service ID", example = "SER001")
    private String id;

    @Schema(description = "Service name", example = "General Consultation")
    private String name;

    @Schema(description = "Duration in minutes", example = "30")
    private int duration;

    @Schema(description = "Price", example = "500.00")
    private BigDecimal price;

    @Schema(description = "Description", example = "Standard medical checkup and consultation")
    private String description;
}