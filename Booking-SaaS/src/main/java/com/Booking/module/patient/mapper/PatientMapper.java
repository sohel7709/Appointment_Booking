package com.Booking.module.patient.mapper;

import com.Booking.module.patient.dto.PatientRequest;
import com.Booking.module.patient.dto.PatientResponse;
import com.Booking.module.patient.entity.Patient;
import org.springframework.stereotype.Component;

/**
 * Maps between {@link Patient} entity and its DTOs.
 * Plain Spring component — no MapStruct dependency required.
 */
@Component
public class PatientMapper {

    /**
     * Converts a {@link PatientRequest} into a new {@link Patient} entity.
     * {@code clinicId} and audit fields are set by the service layer.
     */
    public Patient toEntity(PatientRequest request) {
        return Patient.builder()
                .name(request.getName().trim())
                .mobile(request.getMobile())
                .email(request.getEmail())
                .gender(request.getGender())
                .dob(request.getDob())
                .notes(request.getNotes())
                .build();
    }

    /**
     * Applies mutable fields from {@link PatientRequest} onto an existing entity.
     * Preserves {@code id}, {@code clinicId}, and audit/soft-delete fields.
     */
    public void updateEntity(Patient patient, PatientRequest request) {
        patient.setName(request.getName().trim());
        patient.setMobile(request.getMobile());
        patient.setEmail(request.getEmail());
        patient.setGender(request.getGender());
        patient.setDob(request.getDob());
        patient.setNotes(request.getNotes());
    }

    /**
     * Converts a {@link Patient} entity into a {@link PatientResponse} DTO.
     */
    public PatientResponse toResponse(Patient patient) {
        return PatientResponse.builder()
                .id(patient.getId())
                .clinicId(patient.getClinicId())
                .name(patient.getName())
                .mobile(patient.getMobile())
                .email(patient.getEmail())
                .gender(patient.getGender())
                .dob(patient.getDob())
                .notes(patient.getNotes())
                .createdAt(patient.getCreatedAt())
                .updatedAt(patient.getUpdatedAt())
                .build();
    }
}
