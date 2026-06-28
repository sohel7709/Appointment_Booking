package com.Booking.module.treatment.entity;

import com.Booking.common.audit.Auditable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;

/**
 * MongoDB document representing a dental treatment/service offered by a clinic.
 * Multi-tenant: clinicId is mandatory.
 */
@Document(collection = "treatments")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class Treatment extends Auditable {

    @Id
    private String id;

    @Indexed
    private String clinicId;

    private String name;
    private String code;
    private String description;
    private String category;  // e.g., "Restorative", "Cosmetic", "Orthodontic", "Surgery"

    private BigDecimal defaultPrice;
    private int defaultDurationMinutes;  // expected treatment time

    @Builder.Default
    private boolean active = true;

    private String toothNumber;  // specific tooth if applicable

    @Builder.Default
    private boolean requiresLabWork = false;
}