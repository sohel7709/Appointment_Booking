package com.Booking.module.patient.repository;

import com.Booking.module.patient.entity.Patient;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB repository for {@link Patient} documents.
 *
 * <p>All queries are scoped to a {@code clinicId} and filter out soft-deleted
 * records ({@code deleted = false}) to enforce multi-tenant isolation.
 *
 * <p>Supported indexes (declared on the entity):
 * <ul>
 *   <li>Single-field: {@code clinicId}, {@code mobile}</li>
 *   <li>Compound: {@code (clinicId, mobile)}</li>
 * </ul>
 */
@Repository
public interface PatientRepository extends MongoRepository<Patient, String> {

    // ── Paginated listings ──────────────────────────────────────────────────

    /** All non-deleted patients for a clinic (paginated). */
    Page<Patient> findByClinicIdAndDeletedFalse(String clinicId, Pageable pageable);

    // ── Search ───────────────────────────────────────────────────────────────

    /**
     * Case-insensitive partial-match search on {@code name} within a clinic.
     * Leverages the {@code clinicId} index to narrow the scan.
     */
    Page<Patient> findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(
            String clinicId, String name, Pageable pageable);

    /**
     * Exact or partial-match search on {@code mobile} within a clinic.
     * Uses the compound {@code (clinicId, mobile)} index.
     */
    Page<Patient> findByClinicIdAndMobileContainingAndDeletedFalse(
            String clinicId, String mobile, Pageable pageable);

    // ── Single-record lookups ───────────────────────────────────────────────

    /**
     * Fetch a non-deleted patient by id, scoped to a clinic.
     * Used for both the patient profile view and multi-tenant guard.
     */
    Optional<Patient> findByIdAndClinicIdAndDeletedFalse(String id, String clinicId);

    /** Reuse an existing public-booking patient by exact mobile within a clinic. */
    long countByClinicIdAndDeletedFalse(String clinicId);

    List<Patient> findTop5ByClinicIdAndDeletedFalseOrderByCreatedAtDesc(String clinicId);

    Optional<Patient> findByClinicIdAndMobileAndDeletedFalse(String clinicId, @NotBlank(message = "Mobile number is required") @Pattern(regexp = "^[+]?[0-9]{7,15}$", message = "Mobile must be a valid phone number (7-15 digits, optional leading +)") String mobile);

    /**
     * Cross-clinic lookup by any of several mobile formats — used by the inbound
     * WhatsApp handler, where the sender phone arrives as digits with country code
     * but stored patient numbers may omit it or carry a leading '+'.
     */
    List<Patient> findByMobileInAndDeletedFalse(Collection<String> mobiles);
}
