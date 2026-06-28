package com.Booking.module.availability.entity;

import com.Booking.common.audit.Auditable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;

/**
 * MongoDB document representing a doctor's leave period.
 *
 * <p>Separate collection for leave management as per the feature spec.
 * A doctor is unavailable on every date within [{@code startDate}, {@code endDate}].
 *
 * Collection: doctor_leaves
 */
@Document(collection = "doctor_leaves")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_clinic_doctor_leave", def = "{'clinicId': 1, 'doctorId': 1, 'startDate': 1, 'endDate': 1}")
public class DoctorLeave extends Auditable {

    @Id
    private String id;

    /** Tenant discriminator. */
    @Indexed
    private String clinicId;

    /** References User.id where role = DOCTOR. */
    @Indexed
    private String doctorId;

    /** First day of leave (inclusive). */
    private LocalDate startDate;

    /** Last day of leave (inclusive). */
    private LocalDate endDate;

    /** Optional human-readable reason (vacation, sick, conference …). */
    private String reason;
}
