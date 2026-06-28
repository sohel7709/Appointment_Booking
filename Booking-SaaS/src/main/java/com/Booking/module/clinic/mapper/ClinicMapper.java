package com.Booking.module.clinic.mapper;

import com.Booking.common.enums.ClinicStatus;
import com.Booking.module.clinic.dto.ClinicResponse;
import com.Booking.module.clinic.dto.SubscriptionPlanResponse;
import com.Booking.module.clinic.entity.Clinic;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;

/**
 * MapStruct mapper — Clinic entity ↔ ClinicResponse DTO.
 */
@Mapper(componentModel = "spring")
public interface ClinicMapper {

    @Mapping(target = "createdAt", source = "createdAt")
    @Mapping(target = "updatedAt", source = "updatedAt")
    @Mapping(target = "subscriptionPlan", source = "subscriptionPlan", qualifiedByName = "mapSubscriptionPlan")
    @Mapping(target = "isActive", source = "status", qualifiedByName = "mapIsActive")
    ClinicResponse toResponse(Clinic clinic);

    @Named("mapSubscriptionPlan")
    default SubscriptionPlanResponse mapSubscriptionPlan(String plan) {
        if (plan == null) return null;
        return SubscriptionPlanResponse.builder().name(plan).build();
    }

    @Named("mapIsActive")
    default boolean mapIsActive(ClinicStatus status) {
        return status == ClinicStatus.ACTIVE || status == ClinicStatus.TRIAL;
    }
}
