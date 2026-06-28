package com.Booking.module.dashboard.service;

import com.Booking.common.enums.AppointmentStatus;
import com.Booking.module.dashboard.dto.DashboardMetricsResponse;
import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.aggregation.ConditionalOperators;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final MongoTemplate mongoTemplate;

    public DashboardMetricsResponse getClinicMetrics(String clinicId) {
        LocalDate today = LocalDate.now();
        Document appointmentMetrics = aggregateAppointmentMetrics(clinicId, today);
        long totalPatients = aggregateTotalPatients(clinicId);

        return DashboardMetricsResponse.builder()
                .clinicId(clinicId)
                .date(today)
                .todaysAppointments(readLong(appointmentMetrics, "todaysAppointments"))
                .pending(readLong(appointmentMetrics, "pending"))
                .completed(readLong(appointmentMetrics, "completed"))
                .cancelled(readLong(appointmentMetrics, "cancelled"))
                .totalPatients(totalPatients)
                .build();
    }

    private Document aggregateAppointmentMetrics(String clinicId, LocalDate today) {
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("clinicId").is(clinicId).and("deleted").is(false)),
                Aggregation.group()
                        .sum(ConditionalOperators.when(Criteria.where("appointmentDate").is(today)).then(1).otherwise(0))
                        .as("todaysAppointments")
                        .sum(statusCounter(AppointmentStatus.PENDING))
                        .as("pending")
                        .sum(statusCounter(AppointmentStatus.COMPLETED))
                        .as("completed")
                        .sum(statusCounter(AppointmentStatus.CANCELLED))
                        .as("cancelled")
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(aggregation, "appointments", Document.class);
        return results.getUniqueMappedResult();
    }

    private long aggregateTotalPatients(String clinicId) {
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("clinicId").is(clinicId).and("deleted").is(false)),
                Aggregation.count().as("totalPatients")
        );

        Document result = mongoTemplate.aggregate(aggregation, "patients", Document.class)
                .getUniqueMappedResult();
        return readLong(result, "totalPatients");
    }

    private ConditionalOperators.Cond statusCounter(AppointmentStatus status) {
        return ConditionalOperators.when(Criteria.where("status").is(status)).then(1).otherwise(0);
    }

    private long readLong(Document document, String key) {
        if (document == null || document.get(key) == null) {
            return 0L;
        }
        Number number = document.get(key, Number.class);
        return number.longValue();
    }
}
