package com.Booking.module.prescription.repository;

import com.Booking.module.prescription.entity.Prescription;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface PrescriptionRepository extends MongoRepository<Prescription, String> {

    Optional<Prescription> findByAppointmentId(String appointmentId);

    boolean existsByAppointmentId(String appointmentId);

    Page<Prescription> findByClinicIdAndPatientIdOrderByPrescriptionDateDesc(
            String clinicId, String patientId, Pageable pageable);
}
