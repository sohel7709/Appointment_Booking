package com.Booking.module.service.service;

import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.service.dto.ServiceRequest;
import com.Booking.module.service.dto.ServiceResponse;
import com.Booking.module.service.entity.Service;
import com.Booking.module.service.mapper.ServiceMapper;
import com.Booking.module.service.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Business logic for the Service Management module.
 *
 * <p>All operations are clinic-scoped — the {@code clinicId} path variable from the
 * controller is treated as the authoritative tenant identifier. No operation can
 * read, modify, or delete a service that belongs to a different clinic.
 *
 * <p>Soft delete is used throughout; hard deletes are not supported.
 */
@org.springframework.stereotype.Service
@RequiredArgsConstructor
@Slf4j
public class ServiceService {

    private final ServiceRepository serviceRepository;
    private final ServiceMapper serviceMapper;

    // ─────────────────────────────────────────────────────────────────────────
    // Create
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Creates a new service for the given clinic.
     *
     * @param clinicId the clinic to associate this service with
     * @param request  validated service details
     * @return the persisted service as a response DTO
     * @throws DuplicateResourceException if a service with the same name already exists
     *                                    in this clinic
     */
    public ServiceResponse create(String clinicId, ServiceRequest request) {
        log.debug("Creating service '{}' for clinic '{}'", request.getName(), clinicId);

        guardDuplicateName(clinicId, request.getName(), null);

        Service service = serviceMapper.toEntity(request);
        service.setClinicId(clinicId);

        Service saved = serviceRepository.save(service);
        log.info("Service created: id={}, clinic={}, name={}", saved.getId(), clinicId, saved.getName());
        return serviceMapper.toResponse(saved);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Retrieves a single service by its id, scoped to the clinic.
     *
     * @throws ResourceNotFoundException if the service is not found or belongs to a
     *                                   different clinic
     */
    public ServiceResponse getById(String clinicId, String serviceId) {
        return serviceMapper.toResponse(findServiceOrThrow(clinicId, serviceId));
    }

    /**
     * Paginated list of all non-deleted services for a clinic.
     */
    public Page<ServiceResponse> getAll(String clinicId, Pageable pageable) {
        return serviceRepository
                .findByClinicIdAndDeletedFalse(clinicId, pageable)
                .map(serviceMapper::toResponse);
    }

    /**
     * Paginated list filtered by active / inactive status.
     *
     * @param active {@code true} for active services, {@code false} for deactivated ones
     */
    public Page<ServiceResponse> getByStatus(String clinicId, Boolean active, Pageable pageable) {
        return serviceRepository
                .findByClinicIdAndActiveAndDeletedFalse(clinicId, active, pageable)
                .map(serviceMapper::toResponse);
    }

    /**
     * Paginated name search (case-insensitive, partial match) within a clinic.
     *
     * @param query the search term
     */
    public Page<ServiceResponse> search(String clinicId, String query, Pageable pageable) {
        return serviceRepository
                .findByClinicIdAndNameContainingIgnoreCaseAndDeletedFalse(clinicId, query, pageable)
                .map(serviceMapper::toResponse);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Update
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Updates mutable fields (name, duration, price, description) of a service.
     *
     * @throws ResourceNotFoundException  if the service does not exist in this clinic
     * @throws DuplicateResourceException if another service in the clinic has the same name
     */
    public ServiceResponse update(String clinicId, String serviceId, ServiceRequest request) {
        log.debug("Updating service id='{}' for clinic '{}'", serviceId, clinicId);

        Service service = findServiceOrThrow(clinicId, serviceId);
        guardDuplicateName(clinicId, request.getName(), serviceId);

        serviceMapper.updateEntity(service, request);
        Service saved = serviceRepository.save(service);
        log.info("Service updated: id={}, clinic={}", saved.getId(), clinicId);
        return serviceMapper.toResponse(saved);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Activate / Deactivate
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Activates a previously deactivated service.
     *
     * @throws ResourceNotFoundException if the service does not exist in this clinic
     */
    public ServiceResponse activate(String clinicId, String serviceId) {
        Service service = findServiceOrThrow(clinicId, serviceId);
        service.setActive(true);
        Service saved = serviceRepository.save(service);
        log.info("Service activated: id={}, clinic={}", serviceId, clinicId);
        return serviceMapper.toResponse(saved);
    }

    /**
     * Deactivates an active service, making it invisible for new bookings.
     *
     * @throws ResourceNotFoundException if the service does not exist in this clinic
     */
    public ServiceResponse deactivate(String clinicId, String serviceId) {
        Service service = findServiceOrThrow(clinicId, serviceId);
        service.setActive(false);
        Service saved = serviceRepository.save(service);
        log.info("Service deactivated: id={}, clinic={}", serviceId, clinicId);
        return serviceMapper.toResponse(saved);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Delete (soft)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Soft-deletes a service — sets {@code deleted=true} and {@code active=false}.
     * The document remains in MongoDB for audit purposes.
     *
     * @throws ResourceNotFoundException if the service does not exist in this clinic
     */
    public void delete(String clinicId, String serviceId) {
        Service service = findServiceOrThrow(clinicId, serviceId);
        service.setDeleted(true);
        service.setActive(false);
        serviceRepository.save(service);
        log.info("Service soft-deleted: id={}, clinic={}", serviceId, clinicId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Loads a non-deleted service that belongs to {@code clinicId}.
     * Throws {@link ResourceNotFoundException} if the service is absent or belongs
     * to a different clinic (no data-leakage).
     */
    private Service findServiceOrThrow(String clinicId, String serviceId) {
        Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Service not found with id: " + serviceId));

        if (Boolean.TRUE.equals(service.getDeleted()) ||
                !clinicId.equals(service.getClinicId())) {
            throw new ResourceNotFoundException("Service not found with id: " + serviceId);
        }
        return service;
    }

    /**
     * Throws {@link DuplicateResourceException} when another non-deleted service in the
     * same clinic already has the given name (case-insensitive).
     *
     * @param excludeId the id of the service being updated (null on create)
     */
    private void guardDuplicateName(String clinicId, String name, String excludeId) {
        boolean duplicate = (excludeId == null)
                ? serviceRepository.existsByClinicIdAndNameIgnoreCaseAndDeletedFalse(clinicId, name)
                : serviceRepository.existsByClinicIdAndNameIgnoreCaseAndIdNotAndDeletedFalse(
                        clinicId, name, excludeId);

        if (duplicate) {
            throw new DuplicateResourceException(
                    "A service named '" + name + "' already exists in this clinic");
        }
    }
}
