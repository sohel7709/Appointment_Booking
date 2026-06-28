package com.Booking.module.admin.service;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.enums.Role;
import com.Booking.common.utils.AddressUtils;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.module.admin.dto.ClinicOnboardingRequest;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdminOnboardingService {

    private final ClinicRepository clinicRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    @Transactional
    public Map<String, Object> onboardClinic(ClinicOnboardingRequest request) {
        log.info("Starting onboarding for clinic: {} ({})", request.getClinicName(), request.getSlug());

        // 1. Validations
        if (clinicRepository.existsBySlug(request.getSlug())) {
            throw new DuplicateResourceException("Clinic", "slug", request.getSlug());
        }
        if (clinicRepository.existsByEmailAndDeletedFalse(request.getClinicEmail())) {
            throw new DuplicateResourceException("Clinic", "email", request.getClinicEmail());
        }
        if (clinicRepository.existsByPhoneAndDeletedFalse(request.getClinicPhone())) {
            throw new DuplicateResourceException("Clinic", "phone", request.getClinicPhone());
        }
        if (userRepository.existsByEmailAndDeletedFalse(request.getAdminEmail())) {
            throw new DuplicateResourceException("User", "email", request.getAdminEmail());
        }

        // 2. Create Clinic
        Clinic clinic = Clinic.builder()
                .name(request.getClinicName())
                .slug(request.getSlug())
                .email(request.getClinicEmail())
                .phone(request.getClinicPhone())
                .address(AddressUtils.formatAddress(request.getAddress()))
                .status(ClinicStatus.TRIAL)
                .trialEndsAt(LocalDateTime.now().plusDays(14))
                .subscriptionPlan(StringUtils.hasText(request.getSubscriptionPlan()) ? request.getSubscriptionPlan() : "FREE")
                .build();

        Clinic savedClinic = clinicRepository.save(clinic);
        log.info("Clinic created during onboarding: {}", savedClinic.getId());

        // 3. Create Admin User
        User admin = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getAdminEmail())
                .password(passwordEncoder.encode(request.getAdminPassword()))
                .role(Role.CLINIC_ADMIN)
                .clinicId(savedClinic.getId())
                .active(true)
                .build();

        User savedAdmin = userRepository.save(admin);
        log.info("Clinic admin created during onboarding: {}", savedAdmin.getId());

        // 4. Audit Log
        auditLogService.log("CLINIC_ONBOARDED", "Clinic", savedClinic.getId(),
                String.format("Onboarded clinic '%s' with admin '%s'", savedClinic.getName(), savedAdmin.getEmail()));

        // 5. Response
        Map<String, Object> response = new HashMap<>();
        response.put("clinicId", savedClinic.getId());
        response.put("clinicName", savedClinic.getName());
        response.put("slug", savedClinic.getSlug());
        response.put("adminId", savedAdmin.getId());
        response.put("adminEmail", savedAdmin.getEmail());

        return response;
    }
}
