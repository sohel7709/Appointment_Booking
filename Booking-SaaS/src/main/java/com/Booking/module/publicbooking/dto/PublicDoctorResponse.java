package com.Booking.module.publicbooking.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Public-facing doctor profile response.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Public doctor profile response")
public class PublicDoctorResponse {

    @Schema(description = "Doctor ID", example = "DOC001")
    private String id;

    @Schema(description = "Doctor full name", example = "Dr. Priya Mehta")
    private String name;

    @Schema(description = "Specialization", example = "General Dentistry")
    private String specialization;
}