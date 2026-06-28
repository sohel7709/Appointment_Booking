package com.Booking.security;

import com.Booking.common.enums.Role;
import com.Booking.security.model.SecurityUser;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;

public class SecurityUtils {

    public static String getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null) {
            Object principal = authentication.getPrincipal();
            if (principal instanceof SecurityUser) {
                return ((SecurityUser) principal).getId();
            }
            if (principal instanceof UserDetails) {
                return ((UserDetails) principal).getUsername();
            }
            return authentication.getName();
        }
        return "SYSTEM";
    }

    /** Returns the current authenticated user's display name (first + last name). */
    public static String getCurrentUserName() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null) {
            Object principal = authentication.getPrincipal();
            if (principal instanceof SecurityUser) {
                return ((SecurityUser) principal).getDisplayName();
            }
        }
        return "System";
    }

    /** Returns the current authenticated user's role as a String, or null if not available. */
    public static String getCurrentUserRole() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null) {
            Object principal = authentication.getPrincipal();
            if (principal instanceof SecurityUser) {
                Collection<? extends GrantedAuthority> authorities = ((SecurityUser) principal).getAuthorities();
                return authorities.stream()
                        .map(GrantedAuthority::getAuthority)
                        .filter(a -> a.startsWith("ROLE_"))
                        .findFirst()
                        .map(a -> a.substring(5)) // strip "ROLE_" prefix
                        .orElse(null);
            }
        }
        return null;
    }

    public static String getCurrentClinicId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null) {
            Object principal = authentication.getPrincipal();
            if (principal instanceof SecurityUser) {
                return ((SecurityUser) principal).getClinicId();
            }
        }
        return null;
    }
}
