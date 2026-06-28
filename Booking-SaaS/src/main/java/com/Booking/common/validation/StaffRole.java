package com.Booking.common.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Validates that a Role value is a valid staff role (DOCTOR or RECEPTIONIST).
 * SUPER_ADMIN and CLINIC_ADMIN are NOT staff and will fail this constraint.
 */
@Documented
@Constraint(validatedBy = StaffRoleValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface StaffRole {
    String message() default "Role must be DOCTOR or RECEPTIONIST";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
