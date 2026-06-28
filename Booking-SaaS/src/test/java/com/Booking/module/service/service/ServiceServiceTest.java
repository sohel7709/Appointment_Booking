package com.Booking.module.service.service;

import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.service.dto.ServiceRequest;
import com.Booking.module.service.dto.ServiceResponse;
import com.Booking.module.service.entity.Service;
import com.Booking.module.service.mapper.ServiceMapper;
import com.Booking.module.service.repository.ServiceRepository;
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

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

/**
 * Unit tests for {@link ServiceService}.
 *
 * <p>All external collaborators (repository, mapper) are mocked via Mockito.
 * Each nested class groups tests by feature: Create, Read, Update,
 * Activate/Deactivate, Delete, and Multi-Tenant isolation.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("ServiceService")
class ServiceServiceTest {

    // ── constants ──────────────────────────────────────────────────────────
    private static final String CLINIC_ID  = "clinic-001";
    private static final String SERVICE_ID = "svc-001";

    @Mock  private ServiceRepository serviceRepository;
    @Mock  private ServiceMapper      serviceMapper;
    @InjectMocks private ServiceService serviceService;

    // ── shared fixtures ────────────────────────────────────────────────────
    private Service      service;
    private ServiceRequest  request;
    private ServiceResponse response;

    @BeforeEach
    void setUp() {
        service = Service.builder()
                .id(SERVICE_ID)
                .clinicId(CLINIC_ID)
                .name("Root Canal Treatment")
                .duration(60)
                .price(new BigDecimal("1500.00"))
                .description("Removes infected pulp")
                .active(true)
                .deleted(false)
                .build();

        request = ServiceRequest.builder()
                .name("Root Canal Treatment")
                .duration(60)
                .price(new BigDecimal("1500.00"))
                .description("Removes infected pulp")
                .build();

        response = ServiceResponse.builder()
                .id(SERVICE_ID)
                .clinicId(CLINIC_ID)
                .name("Root Canal Treatment")
                .duration(60)
                .price(new BigDecimal("1500.00"))
                .description("Removes infected pulp")
                .active(true)
                .build();
    }

    // ══════════════════════════════════════════════════════════════════════
    // CREATE
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("create()")
    class CreateTests {

        @Test
        @DisplayName("creates and returns service when name is unique")
        void create_success() {
            given(serviceRepository.existsByClinicIdAndNameIgnoreCaseAndDeletedFalse(CLINIC_ID, request.getName()))
                    .willReturn(false);
            given(serviceMapper.toEntity(request)).willReturn(service);
            given(serviceRepository.save(service)).willReturn(service);
            given(serviceMapper.toResponse(service)).willReturn(response);

            ServiceResponse result = serviceService.create(CLINIC_ID, request);

            assertThat(result).isEqualTo(response);
            assertThat(service.getClinicId()).isEqualTo(CLINIC_ID);
            then(serviceRepository).should().save(service);
        }

        @Test
        @DisplayName("throws DuplicateResourceException when name already exists in clinic")
        void create_duplicateName_throws() {
            given(serviceRepository.existsByClinicIdAndNameIgnoreCaseAndDeletedFalse(CLINIC_ID, request.getName()))
                    .willReturn(true);

            assertThatThrownBy(() -> serviceService.create(CLINIC_ID, request))
                    .isInstanceOf(DuplicateResourceException.class)
                    .hasMessageContaining("Root Canal Treatment");

            then(serviceRepository).should(never()).save(any());
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // READ
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("getById()")
    class GetByIdTests {

        @Test
        @DisplayName("returns service when found in clinic")
        void getById_found() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));
            given(serviceMapper.toResponse(service)).willReturn(response);

            ServiceResponse result = serviceService.getById(CLINIC_ID, SERVICE_ID);

            assertThat(result).isEqualTo(response);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when service does not exist")
        void getById_notFound() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.empty());

            assertThatThrownBy(() -> serviceService.getById(CLINIC_ID, SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when service is soft-deleted")
        void getById_deleted_throws() {
            service.setDeleted(true);
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));

            assertThatThrownBy(() -> serviceService.getById(CLINIC_ID, SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    @Nested
    @DisplayName("getAll()")
    class GetAllTests {

        @Test
        @DisplayName("returns paginated services for a clinic")
        void getAll_returnsPaginatedPage() {
            Pageable pageable = PageRequest.of(0, 20);
            Page<Service> page = new PageImpl<>(List.of(service));
            given(serviceRepository.findByClinicIdAndDeletedFalse(CLINIC_ID, pageable)).willReturn(page);
            given(serviceMapper.toResponse(service)).willReturn(response);

            Page<ServiceResponse> result = serviceService.getAll(CLINIC_ID, pageable);

            assertThat(result.getContent()).containsExactly(response);
            assertThat(result.getTotalElements()).isEqualTo(1);
        }

        @Test
        @DisplayName("returns empty page when clinic has no services")
        void getAll_emptyClinic_returnsEmptyPage() {
            Pageable pageable = PageRequest.of(0, 20);
            given(serviceRepository.findByClinicIdAndDeletedFalse(CLINIC_ID, pageable))
                    .willReturn(Page.empty(pageable));

            Page<ServiceResponse> result = serviceService.getAll(CLINIC_ID, pageable);

            assertThat(result).isEmpty();
        }
    }

    @Nested
    @DisplayName("getByStatus()")
    class GetByStatusTests {

        @Test
        @DisplayName("returns only active services when active=true")
        void getByStatus_active() {
            Pageable pageable = PageRequest.of(0, 20);
            given(serviceRepository.findByClinicIdAndActiveAndDeletedFalse(CLINIC_ID, true, pageable))
                    .willReturn(new PageImpl<>(List.of(service)));
            given(serviceMapper.toResponse(service)).willReturn(response);

            Page<ServiceResponse> result = serviceService.getByStatus(CLINIC_ID, true, pageable);

            assertThat(result.getContent()).containsExactly(response);
        }

        @Test
        @DisplayName("returns only inactive services when active=false")
        void getByStatus_inactive() {
            Pageable pageable = PageRequest.of(0, 20);
            service.setActive(false);
            given(serviceRepository.findByClinicIdAndActiveAndDeletedFalse(CLINIC_ID, false, pageable))
                    .willReturn(new PageImpl<>(List.of(service)));
            given(serviceMapper.toResponse(service)).willReturn(response);

            Page<ServiceResponse> result = serviceService.getByStatus(CLINIC_ID, false, pageable);

            assertThat(result).isNotEmpty();
        }
    }

    @Nested
    @DisplayName("search()")
    class SearchTests {

        @Test
        @DisplayName("returns matching services for keyword")
        void search_returnsMatches() {
            Pageable pageable = PageRequest.of(0, 20);
            given(serviceRepository.findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(
                    CLINIC_ID, "canal", pageable))
                    .willReturn(new PageImpl<>(List.of(service)));
            given(serviceMapper.toResponse(service)).willReturn(response);

            Page<ServiceResponse> result = serviceService.search(CLINIC_ID, "canal", pageable);

            assertThat(result.getContent()).containsExactly(response);
        }

        @Test
        @DisplayName("returns empty page for non-matching keyword")
        void search_noMatch_returnsEmpty() {
            Pageable pageable = PageRequest.of(0, 20);
            given(serviceRepository.findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(
                    CLINIC_ID, "xyz", pageable))
                    .willReturn(Page.empty(pageable));

            Page<ServiceResponse> result = serviceService.search(CLINIC_ID, "xyz", pageable);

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
        @DisplayName("updates and returns service when name is still unique")
        void update_success() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));
            given(serviceRepository.existsByClinicIdAndNameIgnoreCaseAndIdNotAndDeletedFalse(
                    CLINIC_ID, request.getName(), SERVICE_ID))
                    .willReturn(false);
            given(serviceRepository.save(service)).willReturn(service);
            given(serviceMapper.toResponse(service)).willReturn(response);

            ServiceResponse result = serviceService.update(CLINIC_ID, SERVICE_ID, request);

            assertThat(result).isEqualTo(response);
            then(serviceMapper).should().updateEntity(service, request);
        }

        @Test
        @DisplayName("throws DuplicateResourceException when another service has same name")
        void update_duplicateName_throws() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));
            given(serviceRepository.existsByClinicIdAndNameIgnoreCaseAndIdNotAndDeletedFalse(
                    CLINIC_ID, request.getName(), SERVICE_ID))
                    .willReturn(true);

            assertThatThrownBy(() -> serviceService.update(CLINIC_ID, SERVICE_ID, request))
                    .isInstanceOf(DuplicateResourceException.class);

            then(serviceRepository).should(never()).save(any());
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when service does not exist")
        void update_notFound_throws() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.empty());

            assertThatThrownBy(() -> serviceService.update(CLINIC_ID, SERVICE_ID, request))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // ACTIVATE / DEACTIVATE
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("activate()")
    class ActivateTests {

        @Test
        @DisplayName("sets active=true and returns updated service")
        void activate_success() {
            service.setActive(false);
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));
            given(serviceRepository.save(service)).willReturn(service);
            given(serviceMapper.toResponse(service)).willReturn(response);

            ServiceResponse result = serviceService.activate(CLINIC_ID, SERVICE_ID);

            assertThat(service.getActive()).isTrue();
            assertThat(result).isEqualTo(response);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when service not found")
        void activate_notFound_throws() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.empty());

            assertThatThrownBy(() -> serviceService.activate(CLINIC_ID, SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    @Nested
    @DisplayName("deactivate()")
    class DeactivateTests {

        @Test
        @DisplayName("sets active=false and returns updated service")
        void deactivate_success() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));
            given(serviceRepository.save(service)).willReturn(service);
            given(serviceMapper.toResponse(service)).willReturn(response);

            ServiceResponse result = serviceService.deactivate(CLINIC_ID, SERVICE_ID);

            assertThat(service.getActive()).isFalse();
            assertThat(result).isEqualTo(response);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when service not found")
        void deactivate_notFound_throws() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.empty());

            assertThatThrownBy(() -> serviceService.deactivate(CLINIC_ID, SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // DELETE (soft)
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("delete()")
    class DeleteTests {

        @Test
        @DisplayName("soft-deletes service — sets deleted=true and active=false")
        void delete_success() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));
            given(serviceRepository.save(service)).willReturn(service);

            serviceService.delete(CLINIC_ID, SERVICE_ID);

            assertThat(service.getDeleted()).isTrue();
            assertThat(service.getActive()).isFalse();
            then(serviceRepository).should().save(service);
        }

        @Test
        @DisplayName("throws ResourceNotFoundException when service does not exist")
        void delete_notFound_throws() {
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.empty());

            assertThatThrownBy(() -> serviceService.delete(CLINIC_ID, SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);

            then(serviceRepository).should(never()).save(any());
        }

        @Test
        @DisplayName("cannot delete already soft-deleted service")
        void delete_alreadyDeleted_throws() {
            service.setDeleted(true);
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));

            assertThatThrownBy(() -> serviceService.delete(CLINIC_ID, SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ══════════════════════════════════════════════════════════════════════
    // MULTI-TENANT ISOLATION
    // ══════════════════════════════════════════════════════════════════════

    @Nested
    @DisplayName("Multi-tenant isolation")
    class MultiTenantTests {

        @Test
        @DisplayName("getById — blocks access to service from a different clinic")
        void getById_differentClinic_blocked() {
            service.setClinicId("clinic-A");
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));

            assertThatThrownBy(() -> serviceService.getById("clinic-B", SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("update — blocks access to service from a different clinic")
        void update_differentClinic_blocked() {
            service.setClinicId("clinic-A");
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));

            assertThatThrownBy(() -> serviceService.update("clinic-B", SERVICE_ID, request))
                    .isInstanceOf(ResourceNotFoundException.class);

            then(serviceRepository).should(never()).save(any());
        }

        @Test
        @DisplayName("delete — blocks soft-delete of service from a different clinic")
        void delete_differentClinic_blocked() {
            service.setClinicId("clinic-A");
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));

            assertThatThrownBy(() -> serviceService.delete("clinic-B", SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);

            then(serviceRepository).should(never()).save(any());
        }

        @Test
        @DisplayName("activate — blocks activation of service from a different clinic")
        void activate_differentClinic_blocked() {
            service.setClinicId("clinic-A");
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));

            assertThatThrownBy(() -> serviceService.activate("clinic-B", SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("deactivate — blocks deactivation of service from a different clinic")
        void deactivate_differentClinic_blocked() {
            service.setClinicId("clinic-A");
            given(serviceRepository.findById(SERVICE_ID)).willReturn(Optional.of(service));

            assertThatThrownBy(() -> serviceService.deactivate("clinic-B", SERVICE_ID))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }
}
