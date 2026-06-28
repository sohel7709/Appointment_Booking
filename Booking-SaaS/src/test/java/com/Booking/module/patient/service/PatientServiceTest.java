package com.Booking.module.patient.service;

import com.Booking.common.enums.Gender;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.patient.dto.PatientRequest;
import com.Booking.module.patient.dto.PatientResponse;
import com.Booking.module.patient.entity.Patient;
import com.Booking.module.patient.mapper.PatientMapper;
import com.Booking.module.patient.repository.PatientRepository;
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

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

/**
 * Unit tests for {@link PatientService}.
 *
 * <p>All external collaborators (repository, mapper) are mocked via Mockito.
 * Tests are grouped by feature in nested classes: Create, Profile, Listing,
 * Search, Update, Delete, and Multi-Tenant Isolation.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("PatientService")
class PatientServiceTest {

    // ── constants ───────────────────────────────────────────────────────────
    private static final String CLINIC_ID  = "clinic-001";
    private static final String PATIENT_ID = "patient-001";

    @Mock  private PatientRepository patientRepository;
    @Mock  private PatientMapper     patientMapper;
    @InjectMocks private PatientService patientService;

    // ── shared fixtures ─────────────────────────────────────────────────────
    private Patient         patient;
    private PatientRequest  request;
    private PatientResponse response;

    @BeforeEach
    void setUp() {
        patient = Patient.builder()
                .id(PATIENT_ID)
                .clinicId(CLINIC_ID)
                .name("Aisha Khan")
                .mobile("+919876543210")
                .email("aisha@example.com")
                .gender(Gender.FEMALE)
                .dob(LocalDate.of(1990, 5, 14))
                .notes("Allergic to penicillin")
                .build();

        request = PatientRequest.builder()
                .name("Aisha Khan")
                .mobile("+919876543210")
                .email("aisha@example.com")
                .gender(Gender.FEMALE)
                .dob(LocalDate.of(1990, 5, 14))
                .notes("Allergic to penicillin")
                .build();

        response = PatientResponse.builder()
                .id(PATIENT_ID)
                .clinicId(CLINIC_ID)
                .name("Aisha Khan")
                .mobile("+919876543210")
                .email("aisha@example.com")
                .gender(Gender.FEMALE)
                .dob(LocalDate.of(1990, 5, 14))
                .notes("Allergic to penicillin")
                .build();
    }

    // ══════════════════════════════════════════════════════════════════════
    // CREATE
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("create()")
    class CreateTests {

        @Test
        @DisplayName("creates patient and assigns clinicId from path variable")
        void create_success_assignsClinicId() {
            given(patientMapper.toEntity(request)).willReturn(patient);
            given(patientRepository.save(patient)).willReturn(patient);
            given(patientMapper.toResponse(patient)).willReturn(response);

            PatientResponse result = patientService.create(CLINIC_ID, request);

            assertThat(result).isEqualTo(response);
            assertThat(patient.getClinicId()).isEqualTo(CLINIC_ID);
            then(patientRepository).should().save(patient);
        }

        @Test
        @DisplayName("persists and returns the saved entity")
        void create_returnsSavedEntity() {
            given(patientMapper.toEntity(request)).willReturn(patient);
            given(patientRepository.save(patient)).willReturn(patient);
            given(patientMapper.toResponse(patient)).willReturn(response);

            PatientResponse result = patientService.create(CLINIC_ID, request);

            assertThat(result.getName()).isEqualTo("Aisha Khan");
            assertThat(result.getMobile()).isEqualTo("+919876543210");
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // PATIENT PROFILE (getById)
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("getById() — patient profile")
    class GetByIdTests {

        @Test
        @DisplayName("returns patient profile when found in clinic")
        void getById_found() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                    .willReturn(Optional.of(patient));
            given(patientMapper.toResponse(patient)).willReturn(response);

            PatientResponse result = patientService.getById(CLINIC_ID, PATIENT_ID);

            assertThat(result).isEqualTo(response);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when patient not found")
        void getById_notFound_throws() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> patientService.getById(CLINIC_ID, PATIENT_ID))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessageContaining(PATIENT_ID);
        }

        @Test
        @DisplayName("returns profile with all required fields populated")
        void getById_allFieldsPresent() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                    .willReturn(Optional.of(patient));
            given(patientMapper.toResponse(patient)).willReturn(response);

            PatientResponse result = patientService.getById(CLINIC_ID, PATIENT_ID);

            assertThat(result.getId()).isEqualTo(PATIENT_ID);
            assertThat(result.getClinicId()).isEqualTo(CLINIC_ID);
            assertThat(result.getName()).isEqualTo("Aisha Khan");
            assertThat(result.getMobile()).isEqualTo("+919876543210");
            assertThat(result.getGender()).isEqualTo(Gender.FEMALE);
            assertThat(result.getDob()).isEqualTo(LocalDate.of(1990, 5, 14));
            assertThat(result.getNotes()).isEqualTo("Allergic to penicillin");
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // PAGINATED LIST (getAll)
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("getAll()")
    class GetAllTests {

        @Test
        @DisplayName("returns paginated patients for a clinic")
        void getAll_returnsPaginatedResults() {
            Pageable pageable = PageRequest.of(0, 20);
            given(patientRepository.findByClinicIdAndDeletedFalse(CLINIC_ID, pageable))
                    .willReturn(new PageImpl<>(List.of(patient)));
            given(patientMapper.toResponse(patient)).willReturn(response);

            Page<PatientResponse> result = patientService.getAll(CLINIC_ID, pageable);

            assertThat(result.getContent()).containsExactly(response);
            assertThat(result.getTotalElements()).isEqualTo(1);
        }

        @Test
        @DisplayName("returns empty page when clinic has no patients")
        void getAll_emptyClinic_returnsEmptyPage() {
            Pageable pageable = PageRequest.of(0, 20);
            given(patientRepository.findByClinicIdAndDeletedFalse(CLINIC_ID, pageable))
                    .willReturn(Page.empty(pageable));

            Page<PatientResponse> result = patientService.getAll(CLINIC_ID, pageable);

            assertThat(result).isEmpty();
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // SEARCH
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("searchByName()")
    class SearchByNameTests {

        @Test
        @DisplayName("returns matching patients for a name keyword")
        void searchByName_returnsMatches() {
            Pageable pageable = PageRequest.of(0, 20);
            given(patientRepository.findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(
                    CLINIC_ID, "Aisha", pageable))
                    .willReturn(new PageImpl<>(List.of(patient)));
            given(patientMapper.toResponse(patient)).willReturn(response);

            Page<PatientResponse> result = patientService.searchByName(CLINIC_ID, "Aisha", pageable);

            assertThat(result.getContent()).containsExactly(response);
        }

        @Test
        @DisplayName("returns empty page for non-matching name")
        void searchByName_noMatch_returnsEmpty() {
            Pageable pageable = PageRequest.of(0, 20);
            given(patientRepository.findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(
                    CLINIC_ID, "xyz", pageable))
                    .willReturn(Page.empty(pageable));

            Page<PatientResponse> result = patientService.searchByName(CLINIC_ID, "xyz", pageable);

            assertThat(result).isEmpty();
        }
    }

    @Nested
    @DisplayName("searchByMobile()")
    class SearchByMobileTests {

        @Test
        @DisplayName("returns matching patients for a mobile substring")
        void searchByMobile_returnsMatches() {
            Pageable pageable = PageRequest.of(0, 20);
            given(patientRepository.findByClinicIdAndMobileContainingAndDeletedFalse(
                    CLINIC_ID, "98765", pageable))
                    .willReturn(new PageImpl<>(List.of(patient)));
            given(patientMapper.toResponse(patient)).willReturn(response);

            Page<PatientResponse> result = patientService.searchByMobile(CLINIC_ID, "98765", pageable);

            assertThat(result.getContent()).containsExactly(response);
        }

        @Test
        @DisplayName("returns empty page for non-matching mobile")
        void searchByMobile_noMatch_returnsEmpty() {
            Pageable pageable = PageRequest.of(0, 20);
            given(patientRepository.findByClinicIdAndMobileContainingAndDeletedFalse(
                    CLINIC_ID, "00000", pageable))
                    .willReturn(Page.empty(pageable));

            Page<PatientResponse> result = patientService.searchByMobile(CLINIC_ID, "00000", pageable);

            assertThat(result).isEmpty();
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // UPDATE
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("update()")
    class UpdateTests {

        @Test
        @DisplayName("updates and returns the patient")
        void update_success() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                    .willReturn(Optional.of(patient));
            given(patientRepository.save(patient)).willReturn(patient);
            given(patientMapper.toResponse(patient)).willReturn(response);

            PatientResponse result = patientService.update(CLINIC_ID, PATIENT_ID, request);

            assertThat(result).isEqualTo(response);
            then(patientMapper).should().updateEntity(patient, request);
            then(patientRepository).should().save(patient);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when patient does not exist")
        void update_notFound_throws() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> patientService.update(CLINIC_ID, PATIENT_ID, request))
                    .isInstanceOf(ResourceNotFoundException.class);

            then(patientRepository).should(never()).save(any());
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // DELETE (soft)
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("delete()")
    class DeleteTests {

        @Test
        @DisplayName("soft-deletes patient — sets deleted=true and deletedAt")
        void delete_success() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                    .willReturn(Optional.of(patient));
            given(patientRepository.save(patient)).willReturn(patient);

            patientService.delete(CLINIC_ID, PATIENT_ID);

            assertThat(patient.isDeleted()).isTrue();
            assertThat(patient.getDeletedAt()).isNotNull();
            then(patientRepository).should().save(patient);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when patient does not exist")
        void delete_notFound_throws() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, CLINIC_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> patientService.delete(CLINIC_ID, PATIENT_ID))
                    .isInstanceOf(ResourceNotFoundException.class);

            then(patientRepository).should(never()).save(any());
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // MULTI-TENANT ISOLATION
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("Multi-tenant isolation")
    class MultiTenantTests {

        @Test
        @DisplayName("getById — returns empty when patient belongs to a different clinic")
        void getById_differentClinic_blocked() {
            // Repository returns empty because the clinicId doesn't match
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, "clinic-B"))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> patientService.getById("clinic-B", PATIENT_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("update — blocks update when patient belongs to a different clinic")
        void update_differentClinic_blocked() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, "clinic-B"))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> patientService.update("clinic-B", PATIENT_ID, request))
                    .isInstanceOf(ResourceNotFoundException.class);

            then(patientRepository).should(never()).save(any());
        }

        @Test
        @DisplayName("delete — blocks soft-delete when patient belongs to a different clinic")
        void delete_differentClinic_blocked() {
            given(patientRepository.findByIdAndClinicIdAndDeletedFalse(PATIENT_ID, "clinic-B"))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> patientService.delete("clinic-B", PATIENT_ID))
                    .isInstanceOf(ResourceNotFoundException.class);

            then(patientRepository).should(never()).save(any());
        }
    }
}
