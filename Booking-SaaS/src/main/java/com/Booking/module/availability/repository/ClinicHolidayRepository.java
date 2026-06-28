package com.Booking.module.availability.repository;

import com.Booking.module.availability.entity.ClinicHoliday;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * MongoDB repository for {@link ClinicHoliday} documents.
 */
@Repository
public interface ClinicHolidayRepository extends MongoRepository<ClinicHoliday, String> {

    /** Find all holidays for a clinic. */
    List<ClinicHoliday> findByClinicId(String clinicId);

    /** Find a specific holiday by ID within a clinic. */
    Optional<ClinicHoliday> findByIdAndClinicId(String id, String clinicId);

    /** Check if a specific date is a holiday for a clinic. */
    Optional<ClinicHoliday> findByClinicIdAndHolidayDate(String clinicId, LocalDate holidayDate);

    /** Check if a holiday exists for a clinic on a date. */
    boolean existsByClinicIdAndHolidayDate(String clinicId, LocalDate holidayDate);

    /** Find all holidays for a clinic on or after a date. */
    List<ClinicHoliday> findByClinicIdAndHolidayDateGreaterThanEqualOrderByHolidayDateAsc(
            String clinicId, LocalDate date);
}
