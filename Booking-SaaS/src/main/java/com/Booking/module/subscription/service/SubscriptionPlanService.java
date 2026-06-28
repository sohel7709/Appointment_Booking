package com.Booking.module.subscription.service;

import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.subscription.dto.SubscriptionPlanRequest;
import com.Booking.module.subscription.dto.SubscriptionPlanResponse;
import com.Booking.module.subscription.entity.SubscriptionPlan;
import com.Booking.module.subscription.mapper.SubscriptionPlanMapper;
import com.Booking.module.subscription.repository.SubscriptionPlanRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;

@Slf4j
@Service
@RequiredArgsConstructor
public class SubscriptionPlanService {

    private final SubscriptionPlanRepository repository;
    private final SubscriptionPlanMapper mapper;

    // ──────────────────────── Create ────────────────────────

    @Transactional
    public SubscriptionPlanResponse create(SubscriptionPlanRequest request) {
        if (repository.existsByNameAndDeletedFalse(request.getName())) {
            throw new DuplicateResourceException("SubscriptionPlan", "name", request.getName());
        }

        SubscriptionPlan plan = SubscriptionPlan.builder()
                .name(request.getName().trim())
                .description(request.getDescription().trim())
                .price(request.getPrice())
                .billingCycle(request.getBillingCycle())
                .features(request.getFeatures() != null ? request.getFeatures() : new ArrayList<>())
                .maxDoctors(request.getMaxDoctors())
                .maxAppointmentsPerMonth(request.getMaxAppointmentsPerMonth())
                .trialDays(request.getTrialDays())
                .active(request.isActive())
                .build();

        SubscriptionPlan saved = repository.save(plan);
        log.info("SubscriptionPlan created: id={}, name={}", saved.getId(), saved.getName());
        return mapper.toResponse(saved);
    }

    // ──────────────────────── Read ────────────────────────

    public Page<SubscriptionPlanResponse> getAll(Pageable pageable) {
        return repository.findByDeletedFalse(pageable).map(mapper::toResponse);
    }

    public Page<SubscriptionPlanResponse> search(String name, Pageable pageable) {
        return repository.findByNameContainingIgnoreCaseAndDeletedFalse(name, pageable)
                .map(mapper::toResponse);
    }

    public SubscriptionPlanResponse getById(String id) {
        return mapper.toResponse(findOrThrow(id));
    }

    // ──────────────────────── Update ────────────────────────

    @Transactional
    public SubscriptionPlanResponse update(String id, SubscriptionPlanRequest request) {
        SubscriptionPlan plan = findOrThrow(id);

        if (!plan.getName().equalsIgnoreCase(request.getName()) &&
                repository.existsByNameAndIdNotAndDeletedFalse(request.getName(), id)) {
            throw new DuplicateResourceException("SubscriptionPlan", "name", request.getName());
        }

        plan.setName(request.getName().trim());
        plan.setDescription(request.getDescription().trim());
        plan.setPrice(request.getPrice());
        plan.setBillingCycle(request.getBillingCycle());
        plan.setFeatures(request.getFeatures() != null ? request.getFeatures() : new ArrayList<>());
        plan.setMaxDoctors(request.getMaxDoctors());
        plan.setMaxAppointmentsPerMonth(request.getMaxAppointmentsPerMonth());
        plan.setTrialDays(request.getTrialDays());
        plan.setActive(request.isActive());

        SubscriptionPlan updated = repository.save(plan);
        log.info("SubscriptionPlan updated: id={}, name={}", updated.getId(), updated.getName());
        return mapper.toResponse(updated);
    }

    // ──────────────────────── Toggle ─────────────────────────

    @Transactional
    public SubscriptionPlanResponse toggle(String id) {
        SubscriptionPlan plan = findOrThrow(id);
        plan.setActive(!plan.isActive());
        SubscriptionPlan updated = repository.save(plan);
        log.info("SubscriptionPlan toggled: id={}, active={}", updated.getId(), updated.isActive());
        return mapper.toResponse(updated);
    }

    // ──────────────────────── Delete ─────────────────────────

    @Transactional
    public void delete(String id) {
        SubscriptionPlan plan = findOrThrow(id);
        plan.setDeleted(true);
        plan.setDeletedAt(LocalDateTime.now());
        repository.save(plan);
        log.info("SubscriptionPlan soft-deleted: id={}, name={}", id, plan.getName());
    }

    // ──────────────────────── Helper ─────────────────────────

    private SubscriptionPlan findOrThrow(String id) {
        return repository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("SubscriptionPlan", "id", id));
    }
}
