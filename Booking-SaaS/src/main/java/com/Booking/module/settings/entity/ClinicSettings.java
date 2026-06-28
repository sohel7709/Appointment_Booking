package com.Booking.module.settings.entity;

import com.Booking.common.audit.Auditable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Map;

/**
 * MongoDB document representing clinic-specific settings.
 */
@Document(collection = "clinic_settings")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class ClinicSettings extends Auditable {

    @Id
    private String id;

    @Indexed(unique = true)
    private String clinicId;

    private Map<String, Object> settings;
}
