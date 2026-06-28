package com.Booking.module.availability.service;

import com.Booking.common.exception.BadRequestException;
import com.Booking.common.exception.DuplicateResourceException;
import com.Booking.common.exception.ResourceNotFoundException;
import com.Booking.module.availability.dto.HolidayRequest;
import com.Booking.module.availability.dto.HolidayResponse;
import com.Booking.module.availability.entity.ClinicHoliday;
import com.Booking.module.availability.repository.ClinicHolidayRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Manages clinic-wide holidays in the {@code clinic_holidays} collection.
 *
 * <p>Holidays are clinic-scoped. No slots are generated on holiday dates
 * for any doctor in the clinic.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class HolidayService {

    private final ClinicHolidayRepository holidayRepository;

    /**
     * Creates a new holiday for a clinic.
     */
    public HolidayResponse createHoliday(String clinicId, HolidayRequest request) {
        if (holidayRepository.existsByClinicIdAndHolidayDate(clinicId, request.getHolidayDate())) {
            throw new DuplicateResourceException(
                    "Holiday already exists for date: " + request.getHolidayDate());
        }

        ClinicHoliday holiday = ClinicHoliday.builder()
                .clinicId(clinicId)
                .holidayDate(request.getHolidayDate())
                .holidayName(request.getHolidayName())
                .build();

        ClinicHoliday saved = holidayRepository.save(holiday);
        log.info("Holiday created for clinic={}, date={}, name={}",
                clinicId, request.getHolidayDate(), request.getHolidayName());
        return toResponse(saved);
    }

    /**
     * Returns all holidays for a clinic.
     */
    public List<HolidayResponse> getHolidays(String clinicId) {
        return holidayRepository.findByClinicId(clinicId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    /**
     * Deletes a holiday by its ID.
     */
    public void deleteHoliday(String clinicId, String holidayId) {
        ClinicHoliday holiday = holidayRepository.findByIdAndClinicId(holidayId, clinicId)
                .orElseThrow(() -> new ResourceNotFoundException("Holiday not found with id: " + holidayId));
        holidayRepository.delete(holiday);
        log.info("Holiday deleted: id={}, clinic={}", holidayId, clinicId);
    }

    /**
     * Checks if a specific date is a holiday for a clinic.
     */
    public boolean isHoliday(String clinicId, LocalDate date) {
        return holidayRepository.existsByClinicIdAndHolidayDate(clinicId, date);
    }

    private HolidayResponse toResponse(ClinicHoliday holiday) {
        return HolidayResponse.builder()
                .id(holiday.getId())
                .doctorId(null) // Clinic-level holiday
                .date(holiday.getHolidayDate())
                .reason(holiday.getHolidayName())
                .isFullDay(true)
                .startTime(null)
                .endTime(null)
                .build();
    }
}
