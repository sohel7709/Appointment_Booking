package com.Booking.security;

import lombok.extern.slf4j.Slf4j;

/**
 * Thread-local context to hold the current clinicId for multi-tenancy.
 */
@Slf4j
public class ClinicContext {

    private static final ThreadLocal<String> currentClinicId = new ThreadLocal<>();

    public static void setClinicId(String clinicId) {
        log.trace("Setting clinicId in context: {}", clinicId);
        currentClinicId.set(clinicId);
    }

    public static String getClinicId() {
        return currentClinicId.get();
    }

    public static void clear() {
        log.trace("Clearing clinicId from context");
        currentClinicId.remove();
    }
}
