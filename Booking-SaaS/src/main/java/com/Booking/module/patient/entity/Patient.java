package com.Booking.module.patient.entity;

import com.Booking.common.audit.Auditable;
import com.Booking.common.enums.Gender;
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
 * MongoDB document representing a patient belonging to a clinic.
 *
 * <p>Multi-tenant: {@code clinicId} is mandatory and indexed.
 * {@code mobile} is indexed to support fast lookups by phone number.
 * A compound index on {@code (clinicId, mobile)} is added to accelerate
 * tenant-scoped mobile searches.
 *
 * Collection: patients
 */
@Document(collection = "patients")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_clinic_mobile", def = "{'clinicId': 1, 'mobile': 1}")
public class Patient extends Auditable {

    @Id
    private String id;

    /** Clinic this patient belongs to — multi-tenant discriminator. */
    @Indexed
    private String clinicId;

    /** Full name of the patient. */
    private String name;

    /** Mobile number — indexed for fast lookup. */
    @Indexed
    private String mobile;

    /** Email address — optional. */
    private String email;

    /** Biological sex. */
    private Gender gender;

    /** Date of birth. */
    private LocalDate dob;

    /** Free-form clinical notes (allergies, medical history, etc.). */
    private String notes;

    /**
     * Whether the patient consented to receive WhatsApp updates (WhatsApp spec §5.1, §8).
     * Business-initiated WhatsApp messaging requires opt-in; the dispatch worker
     * holds/skips messages when this is false.
     */
    @Builder.Default
    private boolean whatsappOptIn = false;
}
