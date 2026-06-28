package com.Booking.module.user.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * MongoDB document representing a system user.
 * <p>
 * Multi-tenancy: Every user (except SUPER_ADMIN) MUST belong to a clinic.
 * SUPER_ADMIN users have clinicId = null — they can manage all clinics at platform level.
 */
@Document(collection = "users")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_email_clinic", def = "{'email': 1, 'clinicId': 1}", unique = true)
public class User extends Auditable {

    @Id
    private String id;

    @Indexed
    private String clinicId;  // null for SUPER_ADMIN

    private String firstName;
    private String lastName;

    @Indexed
    private String email;

    private String password;
    private String phone;
    private Role role;

    @Builder.Default
    private boolean active = true;

    @Builder.Default
    private boolean emailVerified = false;

    @Builder.Default
    private int tokenVersion = 1;

    private LocalDateTime lastLoginAt;

    // ──────────────────────── Convenience ────────────────────────

    public String getFullName() {
        String f = firstName != null ? firstName.trim() : "";
        String l = lastName  != null ? lastName.trim()  : "";
        String full = (f + " " + l).trim();
        return full.isEmpty() ? "Unknown" : full;
    }
}