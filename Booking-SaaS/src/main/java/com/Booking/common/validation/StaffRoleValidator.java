package com.Booking.common.validation;

import com.Booking.common.enums.Role;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

/**
 * Validates that a Role value is either DOCTOR or RECEPTIONIST.
 */
public class StaffRoleValidator implements ConstraintValidator<StaffRole, Role> {

    @Override
    public boolean isValid(Role role, ConstraintValidatorContext context) {
        if (role == null) return true; // @NotNull handles null check
        return role == Role.DOCTOR || role == Role.RECEPTIONIST;
    }
}
