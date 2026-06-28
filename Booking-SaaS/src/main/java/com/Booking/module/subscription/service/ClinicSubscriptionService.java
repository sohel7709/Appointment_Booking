package com.Booking.module.subscription.service;

import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.clinic.dto.ClinicResponse;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.mapper.ClinicMapper;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.subscription.entity.SubscriptionPlan;
import com.Booking.module.subscription.repository.SubscriptionPlanRepository;
import com.Booking.module.admin.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class ClinicSubscriptionService {

    private final ClinicRepository clinicRepository;
    private final SubscriptionPlanRepository planRepository;
    private final ClinicMapper clinicMapper;
    private final AuditLogService auditLogService;

    /**
     * Assign a subscription plan to a clinic.
     * Sets subscriptionPlan name on the clinic and activates trial if plan has trialDays > 0.
     */
    @Transactional
    public ClinicResponse assignPlan(String clinicId, String planId) {
        Clinic clinic = findClinicOrThrow(clinicId);
        SubscriptionPlan plan = planRepository.findByIdAndDeletedFalse(planId)
                .orElseThrow(() -> new ResourceNotFoundException("SubscriptionPlan", "id", planId));

        clinic.setSubscriptionPlan(plan.getName());

        if (plan.getTrialDays() > 0 && clinic.getTrialEndsAt() == null) {
            clinic.setTrialEndsAt(LocalDateTime.now().plusDays(plan.getTrialDays()));
        }

        Clinic updated = clinicRepository.save(clinic);
        log.info("Plan assigned: clinicId={}, plan={}", clinicId, plan.getName());
        auditLogService.log("PLAN_ASSIGNED", "Clinic", clinicId,
                "Assigned plan '" + plan.getName() + "' to clinic");

        return clinicMapper.toResponse(updated);
    }

    /**
     * Extend a clinic's trial period by the given number of days.
     */
    @Transactional
    public ClinicResponse extendTrial(String clinicId, int days) {
        Clinic clinic = findClinicOrThrow(clinicId);

        if (clinic.getTrialEndsAt() == null) {
            clinic.setTrialEndsAt(LocalDateTime.now().plusDays(days));
        } else {
            clinic.setTrialEndsAt(clinic.getTrialEndsAt().plusDays(days));
        }

        Clinic updated = clinicRepository.save(clinic);
        log.info("Trial extended: clinicId={}, days={}, newDate={}", clinicId, days, updated.getTrialEndsAt());
        auditLogService.log("TRIAL_EXTENDED", "Clinic", clinicId,
                "Trial extended by " + days + " days");

        return clinicMapper.toResponse(updated);
    }

    /**
     * Cancel a clinic's subscription — resets plan to FREE and clears trial.
     */
    @Transactional
    public ClinicResponse cancelSubscription(String clinicId) {
        Clinic clinic = findClinicOrThrow(clinicId);

        String previousPlan = clinic.getSubscriptionPlan();
        clinic.setSubscriptionPlan("FREE");
        clinic.setTrialEndsAt(null);

        Clinic updated = clinicRepository.save(clinic);
        log.info("Subscription cancelled: clinicId={}, previousPlan={}", clinicId, previousPlan);
        auditLogService.log("SUBSCRIPTION_CANCELLED", "Clinic", clinicId,
                "Subscription cancelled (was: " + previousPlan + ")");

        return clinicMapper.toResponse(updated);
    }

    private Clinic findClinicOrThrow(String clinicId) {
        return clinicRepository.findById(clinicId)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Clinic", "id", clinicId));
    }
}
