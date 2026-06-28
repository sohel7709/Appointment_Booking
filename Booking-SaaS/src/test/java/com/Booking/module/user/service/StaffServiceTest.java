package com.Booking.module.user.service;

import com.Booking.common.enums.Role;
import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.user.dto.StaffCreateRequest;
import com.Booking.module.user.dto.StaffResponse;
import com.Booking.module.user.dto.StaffUpdateRequest;
import com.Booking.module.user.entity.User;
import com.Booking.module.user.repository.UserRepository;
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
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.never;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
@DisplayName("StaffService Unit Tests")
class StaffServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private StaffService staffService;

    private static final String CLINIC_ID = "clinic-001";
    private static final String STAFF_ID  = "staff-001";

    private User doctorUser;
    private User receptionistUser;

    @BeforeEach
    void setUp() {
        doctorUser = User.builder()
                .id(STAFF_ID)
                .clinicId(CLINIC_ID)
                .firstName("Priya")
                .lastName("Sharma")
                .email("priya.sharma@sunrise.com")
                .phone("+91-9876543210")
                .password("$2a$hashed")
                .role(Role.DOCTOR)
                .active(true)
                .build();

        receptionistUser = User.builder()
                .id("staff-002")
                .clinicId(CLINIC_ID)
                .firstName("Rahul")
                .lastName("Verma")
                .email("rahul.verma@sunrise.com")
                .phone("+91-9876543211")
                .password("$2a$hashed")
                .role(Role.RECEPTIONIST)
                .active(true)
                .build();
    }

    // ──────────────────────── Create ────────────────────────

    @Nested
    @DisplayName("create()")
    class CreateTests {

        private StaffCreateRequest createRequest;

        @BeforeEach
        void init() {
            createRequest = StaffCreateRequest.builder()
                    .firstName("Priya")
                    .lastName("Sharma")
                    .email("priya.sharma@sunrise.com")
                    .mobile("+91-9876543210")
                    .password("Temp@1234")
                    .role(Role.DOCTOR)
                    .build();
        }

        @Test
        @DisplayName("should create DOCTOR staff successfully")
        void create_doctor_success() {
            given(userRepository.existsByEmailAndClinicIdAndDeletedFalse("priya.sharma@sunrise.com", CLINIC_ID))
                    .willReturn(false);
            given(passwordEncoder.encode("Temp@1234")).willReturn("$2a$hashed");
            given(userRepository.save(any(User.class))).willReturn(doctorUser);

            StaffResponse result = staffService.create(CLINIC_ID, createRequest);

            assertThat(result).isNotNull();
            assertThat(result.getRole()).isEqualTo(Role.DOCTOR);
            assertThat(result.getClinicId()).isEqualTo(CLINIC_ID);
            then(userRepository).should().save(any(User.class));
        }

        @Test
        @DisplayName("should create RECEPTIONIST staff successfully")
        void create_receptionist_success() {
            createRequest.setRole(Role.RECEPTIONIST);
            createRequest.setEmail("rahul.verma@sunrise.com");
            given(userRepository.existsByEmailAndClinicIdAndDeletedFalse("rahul.verma@sunrise.com", CLINIC_ID))
                    .willReturn(false);
            given(passwordEncoder.encode(any())).willReturn("$2a$hashed");
            given(userRepository.save(any())).willReturn(receptionistUser);

            StaffResponse result = staffService.create(CLINIC_ID, createRequest);

            assertThat(result.getRole()).isEqualTo(Role.RECEPTIONIST);
        }

        @Test
        @DisplayName("should throw DuplicateResourceException when email already exists in clinic")
        void create_duplicateEmail_throws() {
            given(userRepository.existsByEmailAndClinicIdAndDeletedFalse("priya.sharma@sunrise.com", CLINIC_ID))
                    .willReturn(true);

            assertThatThrownBy(() -> staffService.create(CLINIC_ID, createRequest))
                    .isInstanceOf(DuplicateResourceException.class)
                    .hasMessageContaining("email");

            then(userRepository).should(never()).save(any());
        }

        @Test
        @DisplayName("should throw BadRequestException for CLINIC_ADMIN role")
        void create_clinicAdminRole_throws() {
            createRequest.setRole(Role.CLINIC_ADMIN);

            assertThatThrownBy(() -> staffService.create(CLINIC_ID, createRequest))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("DOCTOR or RECEPTIONIST");
        }

        @Test
        @DisplayName("should throw BadRequestException for SUPER_ADMIN role")
        void create_superAdminRole_throws() {
            createRequest.setRole(Role.SUPER_ADMIN);

            assertThatThrownBy(() -> staffService.create(CLINIC_ID, createRequest))
                    .isInstanceOf(BadRequestException.class);
        }
    }

    // ──────────────────────── Read ────────────────────────

    @Nested
    @DisplayName("getById()")
    class GetByIdTests {

        @Test
        @DisplayName("should return staff when found in clinic with staff role")
        void getById_success() {
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            StaffResponse result = staffService.getById(CLINIC_ID, STAFF_ID);

            assertThat(result.getId()).isEqualTo(STAFF_ID);
            assertThat(result.getRole()).isEqualTo(Role.DOCTOR);
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when staff not found")
        void getById_notFound_throws() {
            given(userRepository.findById("bad-id")).willReturn(Optional.empty());

            assertThatThrownBy(() -> staffService.getById(CLINIC_ID, "bad-id"))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when staff belongs to a different clinic")
        void getById_wrongClinic_throws() {
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            assertThatThrownBy(() -> staffService.getById("other-clinic", STAFF_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when user has a non-staff role")
        void getById_nonStaffRole_throws() {
            doctorUser.setRole(Role.CLINIC_ADMIN);
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            assertThatThrownBy(() -> staffService.getById(CLINIC_ID, STAFF_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when staff is soft-deleted")
        void getById_deleted_throws() {
            doctorUser.setDeleted(true);
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            assertThatThrownBy(() -> staffService.getById(CLINIC_ID, STAFF_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    @Nested
    @DisplayName("getAll()")
    class GetAllTests {

        @Test
        @DisplayName("should return paginated staff for clinic")
        void getAll_success() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<User> userPage = new PageImpl<>(List.of(doctorUser, receptionistUser));
            given(userRepository.findByClinicIdAndRoleInAndDeletedFalse(CLINIC_ID, StaffService.STAFF_ROLES, pageable))
                    .willReturn(userPage);

            Page<StaffResponse> result = staffService.getAll(CLINIC_ID, pageable);

            assertThat(result.getContent()).hasSize(2);
        }

        @Test
        @DisplayName("should return empty page when no staff exist")
        void getAll_empty() {
            Pageable pageable = PageRequest.of(0, 10);
            given(userRepository.findByClinicIdAndRoleInAndDeletedFalse(CLINIC_ID, StaffService.STAFF_ROLES, pageable))
                    .willReturn(Page.empty());

            Page<StaffResponse> result = staffService.getAll(CLINIC_ID, pageable);

            assertThat(result.getContent()).isEmpty();
        }
    }

    // ──────────────────────── Update ────────────────────────

    @Nested
    @DisplayName("update()")
    class UpdateTests {

        @Test
        @DisplayName("should update staff name, mobile and role")
        void update_success() {
            StaffUpdateRequest req = StaffUpdateRequest.builder()
                    .firstName("Priya Updated")
                    .lastName("Sharma")
                    .mobile("+91-9999999999")
                    .role(Role.RECEPTIONIST)
                    .build();

            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));
            given(userRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

            staffService.update(CLINIC_ID, STAFF_ID, req);

            assertThat(doctorUser.getFirstName()).isEqualTo("Priya Updated");
            assertThat(doctorUser.getPhone()).isEqualTo("+91-9999999999");
            assertThat(doctorUser.getRole()).isEqualTo(Role.RECEPTIONIST);
        }

        @Test
        @DisplayName("should throw BadRequestException for non-staff role (SUPER_ADMIN)")
        void update_invalidRole_throws() {
            StaffUpdateRequest req = StaffUpdateRequest.builder()
                    .firstName("A")
                    .lastName("B")
                    .mobile("+91-0000000000")
                    .role(Role.SUPER_ADMIN)
                    .build();

            assertThatThrownBy(() -> staffService.update(CLINIC_ID, STAFF_ID, req))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("DOCTOR or RECEPTIONIST");
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when staff not found for update")
        void update_notFound_throws() {
            StaffUpdateRequest req = StaffUpdateRequest.builder()
                    .firstName("A").lastName("B").mobile("+91-0000000000").role(Role.DOCTOR).build();
            given(userRepository.findById("bad-id")).willReturn(Optional.empty());

            assertThatThrownBy(() -> staffService.update(CLINIC_ID, "bad-id", req))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ──────────────────────── Enable / Disable ────────────────────────

    @Nested
    @DisplayName("enable()")
    class EnableTests {

        @Test
        @DisplayName("should enable a disabled staff account")
        void enable_success() {
            doctorUser.setActive(false);
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));
            given(userRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

            staffService.enable(CLINIC_ID, STAFF_ID);

            assertThat(doctorUser.isActive()).isTrue();
        }

        @Test
        @DisplayName("should throw BadRequestException when account is already active")
        void enable_alreadyActive_throws() {
            doctorUser.setActive(true);
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            assertThatThrownBy(() -> staffService.enable(CLINIC_ID, STAFF_ID))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("already active");
        }
    }

    @Nested
    @DisplayName("disable()")
    class DisableTests {

        @Test
        @DisplayName("should disable an active staff account")
        void disable_success() {
            doctorUser.setActive(true);
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));
            given(userRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

            staffService.disable(CLINIC_ID, STAFF_ID);

            assertThat(doctorUser.isActive()).isFalse();
        }

        @Test
        @DisplayName("should throw BadRequestException when account is already inactive")
        void disable_alreadyInactive_throws() {
            doctorUser.setActive(false);
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            assertThatThrownBy(() -> staffService.disable(CLINIC_ID, STAFF_ID))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("already inactive");
        }
    }

    // ──────────────────────── Soft Delete ────────────────────────

    @Nested
    @DisplayName("delete()")
    class DeleteTests {

        @Test
        @DisplayName("should soft-delete a staff member")
        void delete_success() {
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));
            given(userRepository.save(any())).willReturn(doctorUser);

            staffService.delete(CLINIC_ID, STAFF_ID);

            assertThat(doctorUser.isDeleted()).isTrue();
            assertThat(doctorUser.isActive()).isFalse();
            assertThat(doctorUser.getDeletedAt()).isNotNull();
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when staff not found")
        void delete_notFound_throws() {
            given(userRepository.findById("bad-id")).willReturn(Optional.empty());

            assertThatThrownBy(() -> staffService.delete(CLINIC_ID, "bad-id"))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw ResourceNotFoundException when staff belongs to a different clinic")
        void delete_wrongClinic_throws() {
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            assertThatThrownBy(() -> staffService.delete("wrong-clinic", STAFF_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ──────────────────────── Multi-Tenant Isolation ────────────────────────

    @Nested
    @DisplayName("Multi-tenant isolation")
    class MultiTenantTests {

        @Test
        @DisplayName("cannot access staff from a different clinic")
        void tenantIsolation_differentClinic_blocked() {
            doctorUser.setClinicId("clinic-A");
            given(userRepository.findById(STAFF_ID)).willReturn(Optional.of(doctorUser));

            // Request from clinic-B should be rejected
            assertThatThrownBy(() -> staffService.getById("clinic-B", STAFF_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("STAFF_ROLES constant contains exactly DOCTOR and RECEPTIONIST")
        void staffRoles_correctValues() {
            assertThat(StaffService.STAFF_ROLES)
                    .containsExactlyInAnyOrder(Role.DOCTOR, Role.RECEPTIONIST)
                    .doesNotContain(Role.SUPER_ADMIN, Role.CLINIC_ADMIN);
        }
    }
}
