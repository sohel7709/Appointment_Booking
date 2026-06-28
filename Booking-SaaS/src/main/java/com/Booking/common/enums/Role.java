package com.Booking.common.enums;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * System-wide roles for RBAC.
 * Supports case-insensitive JSON deserialization.
 */
public enum Role {
    SUPER_ADMIN,
    CLINIC_ADMIN,
    DOCTOR,
    RECEPTIONIST;

    @JsonCreator
    public static Role fromString(String value) {
        if (value == null) return null;
        return Role.valueOf(value.toUpperCase());
    }

    @JsonValue
    public String toValue() {
        return name().toLowerCase();
    }
}