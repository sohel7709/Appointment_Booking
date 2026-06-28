package com.Booking.module.service.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Response DTO for a clinic Service.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Service details response")
public class ServiceResponse {

    @Schema(description = "Service ID", example = "665a1f3c8e4b0d2a1f3c8e4b")
    private String id;

    @Schema(description = "Clinic ID this service belongs to", example = "64a1f3c8e4b0d2a1f3c8e4b0")
    private String clinicId;

    @Schema(description = "Name of the service", example = "Root Canal Treatment")
    private String name;

    @Schema(description = "Duration in minutes", example = "60")
    private Integer duration;

    @Schema(description = "Price of the service", example = "1500.00")
    private BigDecimal price;

    @Schema(description = "Detailed description of the service", example = "A dental procedure to remove infected pulp.")
    private String description;

    @Schema(description = "Whether this service is currently active", example = "true")
    private Boolean active;

    @Schema(description = "Timestamp when the service was created")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "Timestamp when the service was last updated")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
}
