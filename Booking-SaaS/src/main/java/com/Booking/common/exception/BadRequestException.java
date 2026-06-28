package com.Booking.common.exception;

/**
 * Thrown for client-side validation failures or malformed input.
 */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }

    public BadRequestException(String field, String message) {
        super(String.format("Validation failed for field '%s': %s", field, message));
    }
}