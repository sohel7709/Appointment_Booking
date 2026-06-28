package com.Booking.module.availability.repository;

import com.Booking.module.availability.entity.DoctorAvailability;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * MongoDB repository for {@link DoctorAvailability} documents.
 * The unique compound index {@code (clinicId, doctorId)} is enforced on the entity.
 */
@Repository
public interface DoctorAvailabilityRepository extends MongoRepository<DoctorAvailability, String> {

    /** Primary lookup — one record per (clinic, doctor). */
    Optional<DoctorAvailability> findByClinicIdAndDoctorId(String clinicId, String doctorId);

    /** Existence check — used before creating a new availability config. */
    boolean existsByClinicIdAndDoctorId(String clinicId, String doctorId);
}
