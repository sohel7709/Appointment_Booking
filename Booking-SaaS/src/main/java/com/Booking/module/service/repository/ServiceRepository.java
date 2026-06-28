package com.Booking.module.service.repository;

import com.Booking.module.service.entity.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * MongoDB repository for {@link Service} documents.
 *
 * All queries are scoped to a {@code clinicId} and filter out soft-deleted records
 * ({@code deleted = false}) to ensure multi-tenant isolation.
 */
@Repository
public interface ServiceRepository extends MongoRepository<Service, String> {

    Optional<Service> findByIdAndClinicIdAndDeletedFalse(String id, String clinicId);

    // ── Existence checks ────────────────────────────────────────────────────

    /** Duplicate name guard on create — same clinic, not deleted. */
    boolean existsByClinicIdAndNameIgnoreCaseAndDeletedFalse(String clinicId, String name);

    /** Duplicate name guard on update — excludes the record being updated. */
    boolean existsByClinicIdAndNameIgnoreCaseAndIdNotAndDeletedFalse(
            String clinicId, String name, String id);

    // ── Paginated listings ──────────────────────────────────────────────────

    /** All non-deleted services for a clinic (paginated). */
    Page<Service> findByClinicIdAndDeletedFalse(String clinicId, Pageable pageable);

    /** Filter by active flag (paginated). */
    Page<Service> findByClinicIdAndActiveAndDeletedFalse(String clinicId, Boolean active, Pageable pageable);

    /** Public active service list for a clinic. */
    List<Service> findAllByClinicIdAndActiveAndDeletedFalse(String clinicId, Boolean active);

    /** Case-insensitive name search within a clinic (paginated). */
    Page<Service> findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(
            String clinicId, String name, Pageable pageable);
}
