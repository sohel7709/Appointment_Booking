package com.Booking.module.service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Request DTO for creating or updating a Service.
 * Used by CLINIC_ADMIN only (scoped to a specific clinic via path variable).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request payload for creating or updating a clinic service")
public class ServiceRequest {

    @Schema(description = "Name of the service", example = "Root Canal Treatment")
    @NotBlank(message = "Service name is required")
    @Size(min = 2, max = 100, message = "Service name must be between 2 and 100 characters")
    private String name;

    @Schema(description = "Duration of the service in minutes", example = "60")
    @NotNull(message = "Duration is required")
    @Min(value = 1, message = "Duration must be at least 1 minute")
    private Integer duration;

    @Schema(description = "Price of the service", example = "1500.00")
    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.0", inclusive = false, message = "Price must be greater than 0")
    private BigDecimal price;

    @Schema(description = "Detailed description of the service", example = "A dental procedure to remove infected pulp and seal the root canal.")
    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;
}
