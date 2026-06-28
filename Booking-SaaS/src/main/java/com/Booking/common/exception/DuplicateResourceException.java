package com.Booking.common.exception;

/**
 * Thrown when attempting to create a resource that already exists (e.g., duplicate email).
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String resource, String field, Object value) {
        super(String.format("%s already exists with %s: '%s'", resource, field, value));
    }

    public DuplicateResourceException(String message) {
        super(message);
    }
}