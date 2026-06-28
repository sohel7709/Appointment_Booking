package com.Booking.module.notification.entity;

import com.Booking.common.audit.Auditable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "notifications")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class Notification extends Auditable {
    @Id
    private String id;
    private String clinicId;
    private String userId; // recipient
    private String title;
    private String message;
    private boolean read;
}
