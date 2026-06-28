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

import java.util.ArrayList;
import java.util.List;

/**
 * MongoDB document that encodes a doctor's full availability configuration:
 * weekly working hours (with multiple sessions per day) and slot duration.
 *
 * <p>There is at most <em>one</em> active availability document per
 * (clinicId, doctorId) pair — enforced by a unique compound index.
 *
 * <p>Leave management is handled in the {@code doctor_leaves} collection
 * via {@link DoctorLeave}. Holiday management is handled in the
 * {@code clinic_holidays} collection via {@link ClinicHoliday}.
 *
 * Collection: doctor_availability
 */
@Document(collection = "doctor_availability")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_clinic_doctor", def = "{'clinicId': 1, 'doctorId': 1}", unique = true)
public class DoctorAvailability extends Auditable {

    @Id
    private String id;

    /** Tenant discriminator. */
    @Indexed
    private String clinicId;

    /** References User.id where role = DOCTOR. */
    @Indexed
    private String doctorId;

    /**
     * Weekly working-hour schedule — one {@link DaySchedule} per day of the week.
     * Populated with 7 entries (MON–SUN) during setup; non-working days have
     * {@code working = false}.
     *
     * <p>Each day supports multiple sessions (e.g., 10:00-13:00 and 16:00-20:00).
     */
    @Builder.Default
    private List<DaySchedule> weeklySchedule = new ArrayList<>();

    /**
     * Duration in minutes for each generated time-slot.
     * Allowed values: 15, 30, 45, 60.
     */
    @Builder.Default
    private int slotDurationMinutes = 30;
}
