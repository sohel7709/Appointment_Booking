package com.Booking.common.exception;

/**
 * Thrown when a user lacks proper authentication credentials.
 */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}