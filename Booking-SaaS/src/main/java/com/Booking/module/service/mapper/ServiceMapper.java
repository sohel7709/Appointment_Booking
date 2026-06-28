package com.Booking.module.service.mapper;

import com.Booking.module.service.dto.ServiceRequest;
import com.Booking.module.service.dto.ServiceResponse;
import com.Booking.module.service.entity.Service;
import org.springframework.stereotype.Component;

/**
 * Maps between {@link Service} entity and its DTOs.
 */
@Component
public class ServiceMapper {

    /**
     * Converts a {@link ServiceRequest} into a new {@link Service} entity.
     * clinicId and soft-delete defaults are set by the service layer, not here.
     */
    public Service toEntity(ServiceRequest request) {
        return Service.builder()
                .name(request.getName().trim())
                .duration(request.getDuration())
                .price(request.getPrice())
                .description(request.getDescription())
                .build();
    }

    /**
     * Applies mutable fields from {@link ServiceRequest} onto an existing entity.
     * Preserves id, clinicId, active, deleted and audit fields.
     */
    public void updateEntity(Service service, ServiceRequest request) {
        service.setName(request.getName().trim());
        service.setDuration(request.getDuration());
        service.setPrice(request.getPrice());
        service.setDescription(request.getDescription());
    }

    /**
     * Converts a {@link Service} entity into a {@link ServiceResponse} DTO.
     */
    public ServiceResponse toResponse(Service service) {
        return ServiceResponse.builder()
                .id(service.getId())
                .clinicId(service.getClinicId())
                .name(service.getName())
                .duration(service.getDuration())
                .price(service.getPrice())
                .description(service.getDescription())
                .active(service.getActive())
                .createdAt(service.getCreatedAt())
                .updatedAt(service.getUpdatedAt())
                .build();
    }
}
