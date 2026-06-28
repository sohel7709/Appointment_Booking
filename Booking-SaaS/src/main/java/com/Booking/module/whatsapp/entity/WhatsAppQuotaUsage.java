package com.Booking.module.whatsapp.entity;

import com.Booking.common.audit.Auditable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * Monthly WhatsApp send counter per clinic, checked against
 * {@code Clinic.whatsappQuota} before every send (WhatsApp spec §4.4, §11).
 */
@Document(collection = "whatsapp_quota_usage")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
@CompoundIndex(name = "idx_clinic_month", def = "{'clinicId': 1, 'month': 1}", unique = true)
public class WhatsAppQuotaUsage extends Auditable {

    @Id
    private String id;

    private String clinicId;

    /** ISO year-month bucket, e.g. "2026-06". */
    private String month;

    @Builder.Default
    private int countSent = 0;
}
