package com.Booking.module.clinic.repository;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.module.clinic.entity.Clinic;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * MongoDB repository for Clinic documents.
 */
@Repository
public interface ClinicRepository extends MongoRepository<Clinic, String> {

    /** Check slug uniqueness on create — excludes soft-deleted so their slugs can be reused. */
    boolean existsBySlugAndDeletedFalse(String slug);

    /** Check slug uniqueness on update — excludes self and soft-deleted. */
    boolean existsBySlugAndIdNotAndDeletedFalse(String slug, String id);

    boolean existsByEmailAndDeletedFalse(String email);

    boolean existsByPhoneAndDeletedFalse(String phone);

    boolean existsByEmailAndIdNotAndDeletedFalse(String email, String id);

    boolean existsByPhoneAndIdNotAndDeletedFalse(String phone, String id);

    /** @deprecated Use existsBySlugAndDeletedFalse — this includes soft-deleted clinics. */
    @Deprecated
    boolean existsBySlug(String slug);

    /** Find by unique slug. */
    Optional<Clinic> findBySlug(String slug);

    /** Public lookup by active slug. */
    Optional<Clinic> findBySlugAndStatusAndDeletedFalse(String slug, ClinicStatus status);

    /** Find by slug ignoring status (for public booking with TRIAL/ACTIVE filter in service). */
    Optional<Clinic> findBySlugAndDeletedFalse(String slug);

    /** Paginated list of all clinics (for SUPER_ADMIN). */
    Page<Clinic> findByDeletedFalse(Pageable pageable);

    /** Paginated list filtered by status. */
    Page<Clinic> findByStatusAndDeletedFalse(ClinicStatus status, Pageable pageable);

    /** Paginated search by name (case-insensitive contains). */
    Page<Clinic> findByNameContainingIgnoreCaseAndDeletedFalse(String name, Pageable pageable);

    long countByStatusAndDeletedFalse(ClinicStatus status);

    long countByDeletedFalse();
}
