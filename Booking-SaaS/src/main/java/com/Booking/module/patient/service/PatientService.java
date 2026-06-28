package com.Booking.module.patient.service;

import com.Booking.config.websocket.WebSocketService;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.patient.dto.PatientRequest;
import com.Booking.module.patient.dto.PatientResponse;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.mapper.PatientMapper;
import com.Booking.module.patient.repository.PatientRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Business logic for the Patient Management module.
 *
 * <p>All operations are clinic-scoped — the {@code clinicId} path variable from the
 * controller is treated as the authoritative tenant identifier. A patient belonging
 * to clinic-A is invisible to any request scoped to clinic-B.
 *
 * <p>Soft delete is used; hard deletes are not supported.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PatientService {

    private final PatientRepository patientRepository;
    private final PatientMapper     patientMapper;
    private final WebSocketService  webSocketService;

    // ─────────────────────────────────────────────────────────────────────────
    // Create
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Creates a new patient record for the given clinic.
     *
     * <p>If a patient with the same mobile number already exists in this clinic,
     * the existing patient is returned instead of creating a duplicate.
     *
     * @param clinicId the tenant this patient belongs to
     * @param request  validated patient details
     * @return the persisted (or existing) patient as a response DTO
     */
    public PatientResponse create(String clinicId, PatientRequest request) {
        log.debug("Creating patient '{}' for clinic '{}'", request.getName(), clinicId);

        // Check for existing patient with same mobile in this clinic
        if (request.getMobile() != null && !request.getMobile().isBlank()) {
            var existingOpt = patientRepository
                    .findByClinicIdAndMobileAndDeletedFalse(clinicId, request.getMobile());
            if (existingOpt.isPresent()) {
                Patient existing = existingOpt.get();
                log.info("Patient already exists with mobile '{}' in clinic '{}': id={}",
                        request.getMobile(), clinicId, existing.getId());
                return patientMapper.toResponse(existing);
            }
        }

        Patient patient = patientMapper.toEntity(request);
        patient.setClinicId(clinicId);

        Patient saved = patientRepository.save(patient);
        log.info("Patient created: id={}, name={}, clinic={}", saved.getId(), saved.getName(), clinicId);
        
        PatientResponse response = patientMapper.toResponse(saved);
        webSocketService.broadcastClinicEvent(clinicId, "patient_created", response);
        return response;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read — patient profile
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns the full patient profile for a given id, scoped to the clinic.
     *
     * @throws ResourceNotFoundException if the patient does not exist or belongs
     *                                   to a different clinic
     */
    public PatientResponse getById(String clinicId, String patientId) {
        Patient patient = findPatientOrThrow(clinicId, patientId);
        return patientMapper.toResponse(patient);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read — paginated list
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns a paginated list of all non-deleted patients for a clinic.
     */
    public Page<PatientResponse> getAll(String clinicId, Pageable pageable) {
        return patientRepository
                .findByClinicIdAndDeletedFalse(clinicId, pageable)
                .map(patientMapper::toResponse);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Search
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Paginated case-insensitive partial-match search by patient name.
     *
     * @param query partial name to search for
     */
    public Page<PatientResponse> searchByName(String clinicId, String query, Pageable pageable) {
        return patientRepository
                .findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(clinicId, query, pageable)
                .map(patientMapper::toResponse);
    }

    /**
     * Paginated partial-match search by mobile number within a clinic.
     * Uses the compound {@code (clinicId, mobile)} index for performance.
     *
     * @param mobile partial or full mobile number to search
     */
    public Page<PatientResponse> searchByMobile(String clinicId, String mobile, Pageable pageable) {
        return patientRepository
                .findByClinicIdAndMobileContainingAndDeletedFalse(clinicId, mobile, pageable)
                .map(patientMapper::toResponse);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Update
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Updates mutable fields (name, mobile, email, gender, dob, notes) of a patient.
     *
     * @throws ResourceNotFoundException if the patient does not exist in this clinic
     */
    public PatientResponse update(String clinicId, String patientId, PatientRequest request) {
        log.debug("Updating patient id='{}' for clinic '{}'", patientId, clinicId);

        Patient patient = findPatientOrThrow(clinicId, patientId);

        // Conflict guard: if the mobile is being changed to one that already belongs
        // to a *different* non-deleted patient in this clinic, reject the edit rather
        // than create two records sharing a mobile (which would break find-or-fetch).
        if (request.getMobile() != null && !request.getMobile().isBlank()
                && !request.getMobile().equals(patient.getMobile())) {
            patientRepository
                    .findByClinicIdAndMobileAndDeletedFalse(clinicId, request.getMobile())
                    .filter(other -> !other.getId().equals(patientId))
                    .ifPresent(other -> {
                        log.warn("Update conflict: mobile '{}' already used by patient id={} in clinic '{}'",
                                request.getMobile(), other.getId(), clinicId);
                        throw new DuplicateResourceException("Patient", "mobile", request.getMobile());
                    });
        }

        patientMapper.updateEntity(patient, request);

        Patient saved = patientRepository.save(patient);
        log.info("Patient updated: id={}, clinic={}", saved.getId(), clinicId);
        return patientMapper.toResponse(saved);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Delete (soft)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Soft-deletes a patient — sets {@code deleted=true} and {@code deletedAt}.
     * The document is retained in MongoDB for audit and referential integrity.
     *
     * @throws ResourceNotFoundException if the patient does not exist in this clinic
     */
    public void delete(String clinicId, String patientId) {
        Patient patient = findPatientOrThrow(clinicId, patientId);
        patient.setDeleted(true);
        patient.setDeletedAt(LocalDateTime.now());
        patientRepository.save(patient);
        log.info("Patient soft-deleted: id={}, clinic={}", patientId, clinicId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Loads a non-deleted patient that belongs to {@code clinicId}.
     *
     * <p>The repository query {@code findByIdAndClinicIdAndDeletedFalse} performs
     * both the soft-delete filter and clinic isolation check in a single round-trip.
     * A missing result throws {@link ResourceNotFoundException} — no data-leakage.
     */
    private Patient findPatientOrThrow(String clinicId, String patientId) {
        return patientRepository
                .findByIdAndClinicIdAndDeletedFalse(patientId, clinicId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Patient not found with id: " + patientId));
    }
}
