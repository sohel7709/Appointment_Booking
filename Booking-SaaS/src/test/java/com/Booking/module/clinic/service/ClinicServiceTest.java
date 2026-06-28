package com.Booking.module.clinic.service;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.clinic.dto.ClinicRequest;
import com.Booking.module.clinic.dto.ClinicResponse;
import com.Booking.module.clinic.dto.SubscriptionPlanResponse;
import com.Booking.module.clinic.entity.Clinic;
import com.Booking.module.clinic.mapper.ClinicMapper;
import com.Booking.module.clinic.repository.ClinicRepository;
import com.Booking.module.admin.service.AuditLogService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.BDDMockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("ClinicService Unit Tests")
class ClinicServiceTest {

    @Mock
    private ClinicRepository clinicRepository;

    @Mock
    private ClinicMapper clinicMapper;

    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private ClinicService clinicService;

    private Clinic clinic;
    private ClinicRequest request;
    private ClinicResponse response;

    @BeforeEach
    void setUp() {
        clinic = Clinic.builder()
                .id("clinic-001")
                .name("Sunrise Dental Care")
                .slug("sunrise-dental-mumbai")
                .phone("+91-9876543210")
                .email("info@sunrisedental.com")
                .address("123 Main Street, Mumbai")
                .status(ClinicStatus.TRIAL)
                .subscriptionPlan("TRIAL")
                .build();

        request = ClinicRequest.builder()
                .clinicName("Sunrise Dental Care")
                .slug("sunrise-dental-mumbai")
                .phone("+91-9876543210")
                .email("info@sunrisedental.com")
                .address("123 Main Street, Mumbai")
                .subscriptionPlan("STARTER")
                .build();

        response = ClinicResponse.builder()
                .id("clinic-001")
                .name("Sunrise Dental Care")
                .slug("sunrise-dental-mumbai")
                .phone("+91-9876543210")
                .email("info@sunrisedental.com")
                .address("123 Main Street, Mumbai")
                .status(ClinicStatus.TRIAL)
                .subscriptionPlan(SubscriptionPlanResponse.builder().name("STARTER").build())
                .isActive(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    // ──────────────────────── Create ────────────────────────

    @Nested
    @DisplayName("create()")
    class CreateTests {

        @Test
        @DisplayName("should create clinic successfully when slug is unique")
        void create_success() {
            given(clinicRepository.existsBySlug("sunrise-dental-mumbai")).willReturn(false);
            given(clinicRepository.existsByEmailAndDeletedFalse(anyString())).willReturn(false);
            given(clinicRepository.existsByPhoneAndDeletedFalse(anyString())).willReturn(false);
            given(clinicRepository.save(any(Clinic.class))).willReturn(clinic);
            given(clinicMapper.toResponse(clinic)).willReturn(response);

            ClinicResponse result = clinicService.create(request);

            assertThat(result).isNotNull();
            assertThat(result.getSlug()).isEqualTo("sunrise-dental-mumbai");
            then(clinicRepository).should().save(any(Clinic.class));
            then(auditLogService).should().log(eq("CLINIC_CREATED"), eq("Clinic"), any(), any());
        }

        @Test
        @DisplayName("should throw DuplicateResourceException when slug is already taken")
        void create_duplicateSlug_throws() {
            given(clinicRepository.existsBySlug("sunrise-dental-mumbai")).willReturn(true);

            assertThatThrownBy(() -> clinicService.create(request))
                    .isInstanceOf(DuplicateResourceException.class)
                    .hasMessageContaining("slug");

            then(clinicRepository).should(never()).save(any());
        }

        @Test
        @DisplayName("should default subscriptionPlan to TRIAL when not provided")
        void create_defaultSubscriptionPlan() {
            request.setSubscriptionPlan(null);
            given(clinicRepository.existsBySlug(anyString())).willReturn(false);
            given(clinicRepository.existsByEmailAndDeletedFalse(anyString())).willReturn(false);
            given(clinicRepository.existsByPhoneAndDeletedFalse(anyString())).willReturn(false);
            given(clinicRepository.save(any(Clinic.class))).willAnswer(inv -> {
                Clinic saved = inv.getArgument(0);
                assertThat(saved.getSubscriptionPlan()).isEqualTo("TRIAL");
                return clinic;
            });
            given(clinicMapper.toResponse(any())).willReturn(response);

            clinicService.create(request);
        }
    }

    // ──────────────────────── Read ────────────────────────

    @Nested
    @DisplayName("getById()")
    class GetByIdTests {

        @Test
        @DisplayName("should return clinic when found and not deleted")
        void getById_success() {
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));
            given(clinicMapper.toResponse(clinic)).willReturn(response);

            ClinicResponse result = clinicService.getById("clinic-001");

            assertThat(result).isNotNull();
            assertThat(result.getId()).isEqualTo("clinic-001");
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when clinic not found")
        void getById_notFound_throws() {
            given(clinicRepository.findById("bad-id")).willReturn(Optional.empty());

            assertThatThrownBy(() -> clinicService.getById("bad-id"))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when clinic is deleted")
        void getById_deleted_throws() {
            clinic.setDeleted(true);
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));

            assertThatThrownBy(() -> clinicService.getById("clinic-001"))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    @Nested
    @DisplayName("getBySlug()")
    class GetBySlugTests {

        @Test
        @DisplayName("should return clinic by slug")
        void getBySlug_success() {
            given(clinicRepository.findBySlug("sunrise-dental-mumbai")).willReturn(Optional.of(clinic));
            given(clinicMapper.toResponse(clinic)).willReturn(response);

            ClinicResponse result = clinicService.getBySlug("sunrise-dental-mumbai");

            assertThat(result.getSlug()).isEqualTo("sunrise-dental-mumbai");
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when slug not found")
        void getBySlug_notFound_throws() {
            given(clinicRepository.findBySlug("unknown-slug")).willReturn(Optional.empty());

            assertThatThrownBy(() -> clinicService.getBySlug("unknown-slug"))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    @Nested
    @DisplayName("getAll()")
    class GetAllTests {

        @Test
        @DisplayName("should return paginated clinics")
        void getAll_success() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<Clinic> clinicPage = new PageImpl<>(List.of(clinic));
            given(clinicRepository.findByDeletedFalse(pageable)).willReturn(clinicPage);
            given(clinicMapper.toResponse(clinic)).willReturn(response);

            Page<ClinicResponse> result = clinicService.getAll(pageable);

            assertThat(result.getContent()).hasSize(1);
        }
    }

    // ──────────────────────── Update ────────────────────────

    @Nested
    @DisplayName("update()")
    class UpdateTests {

        @Test
        @DisplayName("should update clinic when slug is unchanged")
        void update_sameSlug_success() {
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));
            given(clinicRepository.save(any())).willReturn(clinic);
            given(clinicMapper.toResponse(clinic)).willReturn(response);

            ClinicResponse result = clinicService.update("clinic-001", request);

            assertThat(result).isNotNull();
            then(auditLogService).should().log(eq("CLINIC_UPDATED"), eq("Clinic"), any(), any());
        }

        @Test
        @DisplayName("should update clinic when new slug is unique")
        void update_newUniqueSlug_success() {
            request.setSlug("new-unique-slug");
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));
            given(clinicRepository.existsBySlugAndIdNot("new-unique-slug", "clinic-001")).willReturn(false);
            given(clinicRepository.save(any())).willReturn(clinic);
            given(clinicMapper.toResponse(any())).willReturn(response);

            ClinicResponse result = clinicService.update("clinic-001", request);

            assertThat(result).isNotNull();
        }

        @Test
        @DisplayName("should throw DuplicateResourceException when new slug is taken")
        void update_duplicateSlug_throws() {
            request.setSlug("taken-slug");
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));
            given(clinicRepository.existsBySlugAndIdNot("taken-slug", "clinic-001")).willReturn(true);

            assertThatThrownBy(() -> clinicService.update("clinic-001", request))
                    .isInstanceOf(DuplicateResourceException.class);
        }
    }

    // ──────────────────────── Lifecycle ────────────────────────

    @Nested
    @DisplayName("activate()")
    class ActivateTests {

        @Test
        @DisplayName("should activate a PENDING_VERIFICATION clinic")
        void activate_success() {
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));
            given(clinicRepository.save(any())).willAnswer(inv -> inv.getArgument(0));
            given(clinicMapper.toResponse(any())).willReturn(response);

            ClinicResponse result = clinicService.activate("clinic-001");

            assertThat(clinic.getStatus()).isEqualTo(ClinicStatus.ACTIVE);
            then(auditLogService).should().log(eq("CLINIC_ACTIVATED"), eq("Clinic"), any(), any());
        }

        @Test
        @DisplayName("should throw BadRequestException when clinic is already ACTIVE")
        void activate_alreadyActive_throws() {
            clinic.setStatus(ClinicStatus.ACTIVE);
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));

            assertThatThrownBy(() -> clinicService.activate("clinic-001"))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("already ACTIVE");
        }
    }

    @Nested
    @DisplayName("suspend()")
    class SuspendTests {

        @Test
        @DisplayName("should suspend an ACTIVE clinic")
        void suspend_success() {
            clinic.setStatus(ClinicStatus.ACTIVE);
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));
            given(clinicRepository.save(any())).willAnswer(inv -> inv.getArgument(0));
            given(clinicMapper.toResponse(any())).willReturn(response);

            clinicService.suspend("clinic-001");

            assertThat(clinic.getStatus()).isEqualTo(ClinicStatus.SUSPENDED);
        }

        @Test
        @DisplayName("should throw BadRequestException when clinic is already SUSPENDED")
        void suspend_alreadySuspended_throws() {
            clinic.setStatus(ClinicStatus.SUSPENDED);
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));

            assertThatThrownBy(() -> clinicService.suspend("clinic-001"))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("already SUSPENDED");
        }
    }

    @Nested
    @DisplayName("softDelete()")
    class SoftDeleteTests {

        @Test
        @DisplayName("should mark clinic as deleted")
        void softDelete_success() {
            given(clinicRepository.findById("clinic-001")).willReturn(Optional.of(clinic));
            given(clinicRepository.save(any())).willReturn(clinic);

            clinicService.softDelete("clinic-001");

            assertThat(clinic.isDeleted()).isTrue();
            assertThat(clinic.getDeletedAt()).isNotNull();
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException for non-existent clinic")
        void softDelete_notFound_throws() {
            given(clinicRepository.findById("bad-id")).willReturn(Optional.empty());

            assertThatThrownBy(() -> clinicService.softDelete("bad-id"))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }
}
