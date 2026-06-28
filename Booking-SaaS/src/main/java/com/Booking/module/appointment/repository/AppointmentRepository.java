package com.Booking.module.appointment.repository;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.module.appointment.entity.Appointment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface AppointmentRepository extends MongoRepository<Appointment, String> {

    // ── Basic lookups ─────────────────────────────────────────────────────────

    Optional<Appointment> findByIdAndClinicIdAndDeletedFalse(String id, String clinicId);

    Page<Appointment> findByClinicIdAndDeletedFalse(String clinicId, Pageable pageable);

    // ── By participant ───────────────────────────────────────────────────────

    Page<Appointment> findByClinicIdAndPatientIdAndDeletedFalse(String clinicId, String patientId, Pageable pageable);

    Page<Appointment> findByClinicIdAndDoctorIdAndDeletedFalse(String clinicId, String doctorId, Pageable pageable);

    // ── By date / time ───────────────────────────────────────────────────────

    Page<Appointment> findByClinicIdAndAppointmentDateAndDeletedFalse(String clinicId, LocalDate date, Pageable pageable);

    /** Cross-clinic, by date + status — used by the WhatsApp pre-visit reminder cron. */
    List<Appointment> findByAppointmentDateAndStatusAndDeletedFalse(LocalDate date, AppointmentStatus status);

    /**
     * A patient's actionable upcoming appointments (PENDING/CONFIRMED, today or later),
     * soonest first — used by the inbound WhatsApp handler to resolve which appointment
     * a "confirm"/"cancel" reply refers to.
     */
    List<Appointment> findByClinicIdAndPatientIdAndStatusInAndAppointmentDateGreaterThanEqualAndDeletedFalseOrderByAppointmentDateAscStartTimeAsc(
            String clinicId, String patientId, Collection<AppointmentStatus> statuses, LocalDate fromDate);

    // ── By status ────────────────────────────────────────────────────────────

    Page<Appointment> findByClinicIdAndStatusAndDeletedFalse(String clinicId, AppointmentStatus status, Pageable pageable);

    // ── By doctor + date ─────────────────────────────────────────────────────

    Page<Appointment> findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalse(
            String clinicId, String doctorId, LocalDate date, Pageable pageable);

    // ── Search by patient name (case-insensitive) ────────────────────────────

    @Query("{ 'clinicId': ?0, 'patientName': { $regex: ?1, $options: 'i' }, 'deleted': false }")
    Page<Appointment> searchByPatientName(String clinicId, String query, Pageable pageable);

    // ── Search by patient mobile (via patientId resolution — handled in service) ──

    // ── Slot engine queries ──────────────────────────────────────────────────

    /** All non-cancelled appointments for a doctor on a date — used by the slot engine for overlap checking. */
    List<Appointment> findByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusNot(
            String clinicId, String doctorId, LocalDate date, AppointmentStatus status);

    /** All non-cancelled appointments for a doctor on or after a date — used by the schedule calendar view. */
    List<Appointment> findByClinicIdAndDoctorIdAndAppointmentDateGreaterThanEqualAndDeletedFalseAndStatusNot(
            String clinicId, String doctorId, LocalDate date, AppointmentStatus status);

    /** Double-booking prevention: overlap check for any active status. */
    boolean existsByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusInAndStartTimeLessThanAndEndTimeGreaterThan(
            String clinicId,
            String doctorId,
            LocalDate appointmentDate,
            Collection<AppointmentStatus> statuses,
            LocalTime newEndTime,
            LocalTime newStartTime);

    /** Double-booking prevention excluding a specific appointment ID (for reschedule). */
    boolean existsByClinicIdAndDoctorIdAndAppointmentDateAndDeletedFalseAndStatusInAndStartTimeLessThanAndEndTimeGreaterThanAndIdNot(
            String clinicId,
            String doctorId,
            LocalDate appointmentDate,
            Collection<AppointmentStatus> statuses,
            LocalTime newEndTime,
            LocalTime newStartTime,
            String id);

    // ── Dashboard / analytics ────────────────────────────────────────────────

    long countByClinicIdAndAppointmentDateAndDeletedFalse(String clinicId, LocalDate date);

    long countByAppointmentDateAndDeletedFalse(LocalDate date);

    long countByClinicIdAndStatusAndDeletedFalse(String clinicId, AppointmentStatus status);

    long countByClinicIdAndDeletedFalse(String clinicId);

    List<Appointment> findTop5ByClinicIdAndDeletedFalseOrderByCreatedAtDesc(String clinicId);

    List<Appointment> findTop5ByClinicIdAndAppointmentDateGreaterThanEqualAndDeletedFalseOrderByAppointmentDateAscStartTimeAsc(
            String clinicId, LocalDate date);
}