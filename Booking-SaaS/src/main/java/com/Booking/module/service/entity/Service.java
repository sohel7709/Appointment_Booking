package com.Booking.module.service.entity;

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
 * MongoDB document representing a clinic service (e.g. Root Canal, Teeth Whitening).
 *
 * Services are clinic-scoped — each document references {@code clinicId} for
 * multi-tenant isolation. Managed by CLINIC_ADMIN.
 *
 * Collection: services
 */
@Document(collection = "services")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class Service extends Auditable {

    @Id
    private String id;

    /** Clinic this service belongs to — multi-tenant discriminator. */
    @Indexed
    private String clinicId;

    /** Display name of the service — e.g. "Root Canal Treatment". */
    @Indexed
    private String name;

    /** Duration in minutes — e.g. 30, 60, 90. */
    private Integer duration;

    /** Price of the service. */
    private BigDecimal price;

    /** Detailed description visible to staff and patients. */
    private String description;

    /** Whether this service is currently offered (activate / deactivate). */
    @Builder.Default
    private Boolean active = true;

    /** Soft-delete flag — deleted services are invisible to all queries. */
    @Builder.Default
    private Boolean deleted = false;
}
