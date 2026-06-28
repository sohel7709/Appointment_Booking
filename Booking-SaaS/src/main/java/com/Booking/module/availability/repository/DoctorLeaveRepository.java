package com.Booking.module.availability.repository;

import com.Booking.module.availability.entity.DoctorLeave;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB repository for {@link DoctorLeave} documents.
 */
@Repository
public interface DoctorLeaveRepository extends MongoRepository<DoctorLeave, String> {

    /** Find all leaves for a doctor in a clinic. */
    List<DoctorLeave> findByClinicIdAndDoctorId(String clinicId, String doctorId);

    /** Find a specific leave by ID within a clinic. */
    Optional<DoctorLeave> findByIdAndClinicId(String id, String clinicId);

    /** Check if a doctor has any leave that overlaps a date range. */
    List<DoctorLeave> findByClinicIdAndDoctorIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
            String clinicId, String doctorId, LocalDate endDate, LocalDate startDate);

    /** Check if a doctor is on leave on a specific date. */
    @Query("{ 'clinicId': ?0, 'doctorId': ?1, 'startDate': { $lte: ?2 }, 'endDate': { $gte: ?2 } }")
    List<DoctorLeave> findByClinicIdAndDoctorIdOnDate(String clinicId, String doctorId, LocalDate date);
}
