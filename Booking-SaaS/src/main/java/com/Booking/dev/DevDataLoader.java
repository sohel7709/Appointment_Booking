package com.Booking.dev;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.enums.Role;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;
import org.springframework.boot.CommandLineRunner;

/**
 * Dev-only data loader that creates one user per role for local development.
 * Enabled only for the "dev" profile.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@Profile({"dev", "default"})
public class DevDataLoader implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        try {
            log.info("DevDataLoader: checking seed data...");

            // 1. Seed Clinic (idempotent — uses clinic-1 if not present)
            String clinicId = "clinic-1";
            if (!clinicRepository.existsById(clinicId)) {
                Clinic clinic = Clinic.builder()
                        .id(clinicId)
                        .name("Sunrise Dental Clinic")
                        .slug("sunrise-dental")
                        .email("contact@sunrisedental.com")
                        .phone("+1999999999")
                        .address("123 Health St, Medical District")
                        .status(ClinicStatus.ACTIVE)
                        .subscriptionPlan("PROFESSIONAL")
                        .build();
                clinicRepository.save(clinic);
                log.info("DevDataLoader: seeded default clinic");
            }

            // 2. Seed Users — only create if NOT already present (by email)
            List<User> seedDefinitions = List.of(
                    // SUPER_ADMIN (no clinicId) — default dev credential
                    User.builder()
                            .firstName("Super")
                            .lastName("Admin")
                            .email("superadmin@booking.local")
                            .password(passwordEncoder.encode("SuperAdmin123!"))
                            .phone("+10000000001")
                            .role(Role.SUPER_ADMIN)
                            .clinicId(null)
                            .active(true)
                            .build(),

                    // SUPER_ADMIN (no clinicId) — custom Gmail credential
                    User.builder()
                            .firstName("Super")
                            .lastName("Admin")
                            .email("superadmin@gmail.com")
                            .password(passwordEncoder.encode("SuperAdmin@123"))
                            .phone("+10000000005")
                            .role(Role.SUPER_ADMIN)
                            .clinicId(null)
                            .active(true)
                            .build(),

                    // CLINIC_ADMIN
                    User.builder()
                            .firstName("Clinic")
                            .lastName("Admin")
                            .email("clinicadmin@clinic1.local")
                            .password(passwordEncoder.encode("ClinicAdmin123!"))
                            .phone("+10000000002")
                            .role(Role.CLINIC_ADMIN)
                            .clinicId(clinicId)
                            .active(true)
                            .build(),

                    // DOCTOR
                    User.builder()
                            .firstName("Doc")
                            .lastName("Tor")
                            .email("doctor@clinic1.local")
                            .password(passwordEncoder.encode("Doctor123!"))
                            .phone("+10000000003")
                            .role(Role.DOCTOR)
                            .clinicId(clinicId)
                            .active(true)
                            .build(),

                    // RECEPTIONIST
                    User.builder()
                            .firstName("Recep")
                            .lastName("Tionist")
                            .email("receptionist@clinic1.local")
                            .password(passwordEncoder.encode("Reception123!"))
                            .phone("+10000000004")
                            .role(Role.RECEPTIONIST)
                            .clinicId(clinicId)
                            .active(true)
                            .build()
            );

            int seeded = 0;
            for (User seed : seedDefinitions) {
                // Check if a user with this email already exists
                if (userRepository.findByEmailAndDeletedFalse(seed.getEmail()).isEmpty()) {
                    // Need to set tokenVersion explicitly since @Builder.Default won't apply to persisted entities
                    if (seed.getTokenVersion() == 0) {
                        seed.setTokenVersion(1);
                    }
                    userRepository.save(seed);
                    seeded++;
                    log.info("DevDataLoader: seeded user {}", seed.getEmail());
                } else {
                    log.debug("DevDataLoader: user {} already exists, skipping", seed.getEmail());
                }
            }

            if (seeded > 0) {
                log.info("DevDataLoader: seeded {} new users", seeded);
            } else {
                log.info("DevDataLoader: all seed users already present, nothing to do");
            }
        } catch (Exception e) {
            log.error("DevDataLoader: failed to seed users", e);
        }
    }
}

