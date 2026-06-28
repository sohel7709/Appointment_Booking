package com.Booking.module.publicbooking.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Public-facing clinic profile response.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Public clinic profile response")
public class PublicClinicResponse {

    @Schema(description = "Clinic ID", example = "clinic-uuid")
    private String id;

    @Schema(description = "Clinic name", example = "Smile Dental Clinic")
    private String name;

    @Schema(description = "Clinic slug", example = "smile-dental")
    private String slug;

    @Schema(description = "URL or path to the clinic logo", example = "https://cdn.example.com/logos/smile-dental.png")
    private String logo;

    @Schema(description = "Clinic phone", example = "+919876543210")
    private String phone;

    @Schema(description = "Clinic email", example = "info@smiledental.com")
    private String email;

    @Schema(description = "Clinic address", example = "123 Main Street, Mumbai")
    private String address;

    @Schema(description = "Description", example = "Premium dental care clinic")
    private String description;

    @Schema(description = "List of doctors at the clinic")
    private List<PublicDoctorResponse> doctors;

    @Schema(description = "List of services offered")
    private List<PublicServiceResponse> services;

    @Schema(description = "Clinic working hours")
    private PublicWorkingHoursResponse workingHours;
}