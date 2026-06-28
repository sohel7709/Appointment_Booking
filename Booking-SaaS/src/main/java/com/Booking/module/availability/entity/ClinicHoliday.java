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
 * MongoDB document representing a clinic-wide holiday.
 *
 * <p>Separate collection for holiday management as per the feature spec.
 * No slots are generated on holiday dates for any doctor in the clinic.
 *
 * Collection: clinic_holidays
 */
@Document(collection = "clinic_holidays")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_clinic_date", def = "{'clinicId': 1, 'holidayDate': 1}", unique = true)
public class ClinicHoliday extends Auditable {

    @Id
    private String id;

    /** Tenant discriminator. */
    @Indexed
    private String clinicId;

    /** The date that is blocked as a holiday. */
    private LocalDate holidayDate;

    /** Name/description of the holiday (e.g., "Christmas", "Diwali"). */
    private String holidayName;
}
