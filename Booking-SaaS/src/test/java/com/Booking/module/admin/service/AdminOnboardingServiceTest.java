package com.Booking.module.admin.service;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.module.admin.dto.ClinicOnboardingRequest;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
import com.Booking.common.exception.DuplicateResourceException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AdminOnboardingServiceTest {

    @Mock
    private ClinicRepository clinicRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private AdminOnboardingService onboardingService;

    @Test
    @DisplayName("onboardClinic - should successfully onboard clinic and admin")
    void onboardClinic_Success() {
        // Given
        ClinicOnboardingRequest request = ClinicOnboardingRequest.builder()
                .clinicName("Test Clinic")
                .slug("test-clinic")
                .clinicEmail("clinic@test.com")
                .clinicPhone("1234567890")
                .address("123 Street")
                .subscriptionPlan("STARTER")
                .firstName("Admin")
                .lastName("User")
                .adminEmail("admin@test.com")
                .adminPassword("password123")
                .build();

        given(clinicRepository.existsBySlug(anyString())).willReturn(false);
        given(clinicRepository.existsByEmailAndDeletedFalse(anyString())).willReturn(false);
        given(clinicRepository.existsByPhoneAndDeletedFalse(anyString())).willReturn(false);
        given(userRepository.existsByEmailAndDeletedFalse(anyString())).willReturn(false);

        Clinic savedClinic = Clinic.builder()
                .id("clinic-123")
                .name(request.getClinicName())
                .slug(request.getSlug())
                .status(ClinicStatus.TRIAL)
                .build();
        given(clinicRepository.save(any(Clinic.class))).willReturn(savedClinic);

        User savedAdmin = User.builder()
                .id("user-123")
                .email(request.getAdminEmail())
                .build();
        given(userRepository.save(any(User.class))).willReturn(savedAdmin);
        given(passwordEncoder.encode(anyString())).willReturn("encoded-password");

        // When
        Map<String, Object> response = onboardingService.onboardClinic(request);

        // Then
        assertThat(response.get("clinicId")).isEqualTo("clinic-123");
        assertThat(response.get("adminId")).isEqualTo("user-123");
        verify(auditLogService, times(1)).log(eq("CLINIC_ONBOARDED"), eq("Clinic"), eq("clinic-123"), anyString());
    }

    @Test
    @DisplayName("onboardClinic - should throw exception if slug exists")
    void onboardClinic_DuplicateSlug() {
        ClinicOnboardingRequest request = ClinicOnboardingRequest.builder()
                .slug("existing-slug")
                .build();

        given(clinicRepository.existsBySlug("existing-slug")).willReturn(true);

        assertThrows(DuplicateResourceException.class, () -> onboardingService.onboardClinic(request));
        verify(clinicRepository, never()).save(any());
    }
}
