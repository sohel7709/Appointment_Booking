package com.Booking.module.user.repository;

import com.Booking.common.enums.Role;
import com.Booking.module.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB repository for {@link User} documents.
 */
@Repository
public interface UserRepository extends MongoRepository<User, String> {

    // ──────────────────── Query by email ────────────────────

    Optional<User> findByEmailAndDeletedFalse(String email);

    Optional<User> findByEmailAndClinicIdAndDeletedFalse(String email, String clinicId);

    Optional<User> findByIdAndDeletedFalse(String id);

    Optional<User> findByIdAndClinicIdAndDeletedFalse(String id, String clinicId);

    boolean existsByEmailAndDeletedFalse(String email);

    boolean existsByEmailAndClinicIdAndDeletedFalse(String email, String clinicId);

    // ──────────────────── Query by clinic (tenant) ────────────────────

    List<User> findByClinicIdAndDeletedFalse(String clinicId);

    Page<User> findByClinicIdAndDeletedFalse(String clinicId, Pageable pageable);

    // ──────────────────── Query by role ────────────────────

    List<User> findByRoleAndDeletedFalse(Role role);

    Page<User> findByRoleAndDeletedFalse(Role role, Pageable pageable);

    Page<User> findByClinicIdAndRoleAndDeletedFalse(String clinicId, Role role, Pageable pageable);

    // ──────────────────── Staff queries (DOCTOR | RECEPTIONIST) ────────────────────

    /** All staff for a clinic — any staff role. */
    Page<User> findByClinicIdAndRoleInAndDeletedFalse(String clinicId, Collection<Role> roles, Pageable pageable);

    /** Staff filtered by active/inactive status. */
    Page<User> findByClinicIdAndRoleInAndActiveAndDeletedFalse(
            String clinicId, Collection<Role> roles, boolean active, Pageable pageable);

    /** Staff filtered by a single role (e.g. only DOCTORs). */
    Page<User> findByClinicIdAndRoleAndActiveAndDeletedFalse(
            String clinicId, Role role, boolean active, Pageable pageable);

    /** List of active doctors for public booking — returns all matching. */
    List<User> findByClinicIdAndRoleAndActiveTrueAndDeletedFalse(
            String clinicId, Role role);

    /** Name search across first and last name for staff roles. */
    Page<User> findByClinicIdAndRoleInAndFirstNameContainingIgnoreCaseAndDeletedFalse(
            String clinicId, Collection<Role> roles, String firstName, Pageable pageable);

    Page<User> findByClinicIdAndRoleInAndLastNameContainingIgnoreCaseAndDeletedFalse(
            String clinicId, Collection<Role> roles, String lastName, Pageable pageable);

    /** Email search for staff roles. */
    Page<User> findByClinicIdAndRoleInAndEmailContainingIgnoreCaseAndDeletedFalse(
            String clinicId, Collection<Role> roles, String email, Pageable pageable);

    // ──────────────────── Generic search ────────────────────

    Page<User> findByClinicIdAndFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseAndDeletedFalse(
            String clinicId, String firstName, String lastName, Pageable pageable);

    Page<User> findByClinicIdAndEmailContainingIgnoreCaseAndDeletedFalse(
            String clinicId, String email, Pageable pageable);

    long countByClinicIdAndDeletedFalse(String clinicId);

    long countByClinicIdAndRoleAndDeletedFalse(String clinicId, Role role);

    Page<User> findByDeletedFalse(Pageable pageable);

    long countByDeletedFalse();
}
