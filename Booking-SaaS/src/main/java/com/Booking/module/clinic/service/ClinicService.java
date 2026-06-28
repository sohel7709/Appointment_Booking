package com.Booking.module.clinic.service;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.clinic.dto.ClinicRequest;
import com.Booking.module.clinic.dto.ClinicResponse;
import com.Booking.common.utils.AddressUtils;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.mapper.ClinicMapper;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.admin.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;

/**
 * Business logic for Clinic management.
 * Accessible to SUPER_ADMIN only (enforced at controller layer).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ClinicService {

    private final ClinicRepository clinicRepository;
    private final ClinicMapper clinicMapper;
    private final AuditLogService auditLogService;

    // ──────────────────────── Create ────────────────────────

    @Transactional
    public ClinicResponse create(ClinicRequest request) {
        // Slug uniqueness check — excludes soft-deleted clinics so their slugs can be reclaimed
        if (clinicRepository.existsBySlugAndDeletedFalse(request.getSlug())) {
            throw new DuplicateResourceException("Clinic", "slug", request.getSlug());
        }
        if (clinicRepository.existsByEmailAndDeletedFalse(request.getEmail())) {
            throw new DuplicateResourceException("Clinic", "email", request.getEmail());
        }
        if (clinicRepository.existsByPhoneAndDeletedFalse(request.getPhone())) {
            throw new DuplicateResourceException("Clinic", "phone", request.getPhone());
        }

        Clinic clinic = Clinic.builder()
                .name(request.getClinicName())
                .slug(request.getSlug())
                .phone(request.getPhone())
                .email(request.getEmail())
                .address(AddressUtils.formatAddress(request.getAddress()))
                .status(ClinicStatus.ACTIVE)
                .trialEndsAt(LocalDateTime.now().plusDays(14)) // Default 14 days trial
                .subscriptionPlan(
                        StringUtils.hasText(request.getSubscriptionPlan())
                                ? request.getSubscriptionPlan()
                                : "FREE"
                )
                .build();

        Clinic saved = clinicRepository.save(clinic);
        log.info("Clinic created: id={}, slug={}, name={}", saved.getId(), saved.getSlug(), saved.getName());
        
        auditLogService.log("CLINIC_CREATED", "Clinic", saved.getId(), "Created clinic: " + saved.getName());
        
        return clinicMapper.toResponse(saved);
    }

    // ──────────────────────── Read ────────────────────────

    public ClinicResponse getById(String id) {
        return clinicMapper.toResponse(findByIdOrThrow(id));
    }

    public ClinicResponse getBySlug(String slug) {
        Clinic clinic = clinicRepository.findBySlug(slug)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Clinic", "slug", slug));
        return clinicMapper.toResponse(clinic);
    }

    public Page<ClinicResponse> getAll(Pageable pageable) {
        return clinicRepository.findByDeletedFalse(pageable)
                .map(clinicMapper::toResponse);
    }

    public Page<ClinicResponse> getByStatus(ClinicStatus status, Pageable pageable) {
        return clinicRepository.findByStatusAndDeletedFalse(status, pageable)
                .map(clinicMapper::toResponse);
    }

    public Page<ClinicResponse> searchByName(String name, Pageable pageable) {
        return clinicRepository.findByNameContainingIgnoreCaseAndDeletedFalse(name, pageable)
                .map(clinicMapper::toResponse);
    }

    // ──────────────────────── Update ────────────────────────

    @Transactional
    public ClinicResponse update(String id, ClinicRequest request) {
        Clinic clinic = findByIdOrThrow(id);

        // Slug uniqueness check — excludes self and soft-deleted clinics
        if (!clinic.getSlug().equals(request.getSlug()) &&
                clinicRepository.existsBySlugAndIdNotAndDeletedFalse(request.getSlug(), id)) {
            throw new DuplicateResourceException("Clinic", "slug", request.getSlug());
        }
        if (!clinic.getEmail().equals(request.getEmail()) &&
                clinicRepository.existsByEmailAndIdNotAndDeletedFalse(request.getEmail(), id)) {
            throw new DuplicateResourceException("Clinic", "email", request.getEmail());
        }
        if (!clinic.getPhone().equals(request.getPhone()) &&
                clinicRepository.existsByPhoneAndIdNotAndDeletedFalse(request.getPhone(), id)) {
            throw new DuplicateResourceException("Clinic", "phone", request.getPhone());
        }

        clinic.setName(request.getClinicName());
        clinic.setSlug(request.getSlug());
        clinic.setPhone(request.getPhone());
        clinic.setEmail(request.getEmail());
        clinic.setAddress(AddressUtils.formatAddress(request.getAddress()));
        
        if (StringUtils.hasText(request.getSubscriptionPlan())) {
            clinic.setSubscriptionPlan(request.getSubscriptionPlan());
        }

        Clinic updated = clinicRepository.save(clinic);
        log.info("Clinic updated: id={}, slug={}", updated.getId(), updated.getSlug());
        
        auditLogService.log("CLINIC_UPDATED", "Clinic", updated.getId(), "Updated clinic details");
        
        return clinicMapper.toResponse(updated);
    }

    // ──────────────────────── Lifecycle ────────────────────────

    @Transactional
    public ClinicResponse activate(String id) {
        Clinic clinic = findByIdOrThrow(id);
        if (clinic.getStatus() == ClinicStatus.ACTIVE) {
            throw new BadRequestException("Clinic is already ACTIVE");
        }
        clinic.setStatus(ClinicStatus.ACTIVE);
        Clinic updated = clinicRepository.save(clinic);
        log.info("Clinic activated: id={}, slug={}", updated.getId(), updated.getSlug());
        
        auditLogService.log("CLINIC_ACTIVATED", "Clinic", updated.getId(), "Activated clinic");
        
        return clinicMapper.toResponse(updated);
    }

    @Transactional
    public ClinicResponse suspend(String id) {
        Clinic clinic = findByIdOrThrow(id);
        if (clinic.getStatus() == ClinicStatus.SUSPENDED) {
            throw new BadRequestException("Clinic is already SUSPENDED");
        }
        clinic.setStatus(ClinicStatus.SUSPENDED);
        Clinic updated = clinicRepository.save(clinic);
        log.info("Clinic suspended: id={}, slug={}", updated.getId(), updated.getSlug());
        
        auditLogService.log("CLINIC_SUSPENDED", "Clinic", updated.getId(), "Suspended clinic");
        
        return clinicMapper.toResponse(updated);
    }

    @Transactional
    public ClinicResponse deactivate(String id) {
        Clinic clinic = findByIdOrThrow(id);
        if (clinic.getStatus() == ClinicStatus.SUSPENDED) {
            throw new BadRequestException("Clinic is already SUSPENDED");
        }
        clinic.setStatus(ClinicStatus.SUSPENDED);
        Clinic updated = clinicRepository.save(clinic);
        log.info("Clinic deactivated (SUSPENDED): id={}, slug={}", updated.getId(), updated.getSlug());
        return clinicMapper.toResponse(updated);
    }

    @Transactional
    public void softDelete(String id) {
        Clinic clinic = findByIdOrThrow(id);
        // Release the slug so it can be reused by a new clinic after deletion.
        // The original slug is captured in the audit log before clearing.
        String originalSlug = clinic.getSlug();
        clinic.setSlug("deleted-" + id);
        clinic.setDeleted(true);
        clinic.setDeletedAt(LocalDateTime.now());
        clinicRepository.save(clinic);
        log.info("Clinic soft-deleted: id={}, originalSlug={}", id, originalSlug);
        auditLogService.log("CLINIC_DELETED", "Clinic", id, "Deleted clinic (slug was: " + originalSlug + ")");
    }

    // ──────────────────── Slug Availability ────────────────────

    /**
     * Checks whether a slug is available for use.
     *
     * @param slug       the slug to check
     * @param excludeId  if non-null, excludes this clinic from the check (for edit flow)
     * @return {@code true} if the slug is free to use
     */
    public boolean isSlugAvailable(String slug, String excludeId) {
        if (excludeId != null && !excludeId.isBlank()) {
            return !clinicRepository.existsBySlugAndIdNotAndDeletedFalse(slug, excludeId);
        }
        return !clinicRepository.existsBySlugAndDeletedFalse(slug);
    }

    // ──────────────────── Internal Helper ────────────────────

    @Transactional
    public ClinicResponse extendTrial(String id, int days) {
        Clinic clinic = findByIdOrThrow(id);
        if (clinic.getTrialEndsAt() == null) {
            clinic.setTrialEndsAt(LocalDateTime.now().plusDays(days));
        } else {
            clinic.setTrialEndsAt(clinic.getTrialEndsAt().plusDays(days));
        }
        Clinic updated = clinicRepository.save(clinic);
        log.info("Clinic trial extended: id={}, slug={}, newDate={}", updated.getId(), updated.getSlug(), updated.getTrialEndsAt());
        return clinicMapper.toResponse(updated);
    }

    @Transactional
    public ClinicResponse updatePlan(String id, String plan) {
        Clinic clinic = findByIdOrThrow(id);
        clinic.setSubscriptionPlan(plan);
        Clinic updated = clinicRepository.save(clinic);
        log.info("Clinic plan updated: id={}, slug={}, plan={}", updated.getId(), updated.getSlug(), plan);
        
        auditLogService.log("PLAN_CHANGED", "Clinic", updated.getId(), "Changed plan to: " + plan);
        
        return clinicMapper.toResponse(updated);
    }

    private Clinic findByIdOrThrow(String id) {
        return clinicRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Clinic", "id", id));
    }
}
