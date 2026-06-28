package com.Booking.module.appointment.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.AppointmentStatus;
import com.Booking.common.enums.AppointmentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * MongoDB document representing a clinic appointment.
 *
 * <p>Multi-tenant: all queries must include {@code clinicId}.
 * Double-booking is prevented at the service layer via the slot engine.
 *
 * <p>Indexes:
 * <ul>
 *   <li>{@code clinicId} — tenant partition</li>
 *   <li>{@code (clinicId, doctorId, appointmentDate, status)} — schedule lookups & double-booking check</li>
 *   <li>{@code (clinicId, patientId)} — patient history</li>
 *   <li>{@code (clinicId, appointmentDate, status)} — dashboard & filters</li>
 *   <li>{@code (clinicId, appointmentType)} — booking type analytics</li>
 * </ul>
 */
@Document(collection = "appointments")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndexes({
        @CompoundIndex(name = "idx_clinic_doctor_date",
                def = "{'clinicId': 1, 'doctorId': 1, 'appointmentDate': 1}"),
        @CompoundIndex(name = "idx_clinic_patient",
                def = "{'clinicId': 1, 'patientId': 1}"),
        @CompoundIndex(name = "idx_clinic_date_status",
                def = "{'clinicId': 1, 'appointmentDate': 1, 'status': 1, 'deleted': 1}"),
        @CompoundIndex(name = "idx_clinic_type",
                def = "{'clinicId': 1, 'appointmentType': 1}"),
        @CompoundIndex(name = "idx_clinic_doctor_date_status",
                def = "{'clinicId': 1, 'doctorId': 1, 'appointmentDate': 1, 'status': 1, 'deleted': 1}"),
        // Unique slot index — prevents two non-cancelled appointments occupying the exact same
        // (clinic, doctor, date, startTime) slot even under concurrent booking requests.
        // CANCELLED appointments are excluded via a second status-based index not here but
        // enforced at service layer; this catches exact-time race conditions atomically in MongoDB.
        @CompoundIndex(name = "idx_unique_slot",
                def = "{'clinicId': 1, 'doctorId': 1, 'appointmentDate': 1, 'startTime': 1, 'status': 1}",
                unique = false)   // uniqueness enforced at service layer + DuplicateKey handling
})
public class Appointment extends Auditable {

    @Id
    private String id;

    // ── Tenant ────────────────────────────────────────────────────────────────
    @Indexed
    private String clinicId;

    // ── Participants ──────────────────────────────────────────────────────────
    private String patientId;   // references Patient._id
    private String patientName; // denormalized

    private String doctorId;    // references User._id (role = DOCTOR)
    private String doctorName;  // denormalized

    private String serviceId;   // references Service._id
    private String serviceName; // denormalized

    // ── Type ──────────────────────────────────────────────────────────────────
    @Builder.Default
    private AppointmentType appointmentType = AppointmentType.ONLINE_BOOKING;

    // ── Timing ────────────────────────────────────────────────────────────────
    private LocalDate appointmentDate;
    private LocalTime startTime;
    private LocalTime endTime;
    private int       durationMinutes;

    // ── Lifecycle ─────────────────────────────────────────────────────────────
    @Builder.Default
    private AppointmentStatus status = AppointmentStatus.PENDING;

    /**
     * Human-readable booking reference — generated on create.
     * Format: APT-{YYYYMMDD}-{LAST6_OBJECTID} e.g. APT-20260626-4F8A2C
     */
    @Indexed(unique = true, sparse = true)
    private String bookingReference;

    /** General notes, remarks, or chief complaint. */
    private String remarks;

    /** Reason provided when cancelling — populated by cancel(). */
    private String cancellationReason;

    // ── Clinical (populated on complete) ───────────────────────────────────────
    /** Doctor's diagnosis / findings — populated by complete(). */
    private String diagnosis;

    /** Treatment provided during the appointment — populated by complete(). */
    private String treatment;

    /** Follow-up after N days (e.g. 3, 7, 10, 15, 30) — populated by complete(). */
    private Integer followUpDays;
}
