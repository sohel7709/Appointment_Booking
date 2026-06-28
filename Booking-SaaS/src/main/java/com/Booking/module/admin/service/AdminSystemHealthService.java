package com.Booking.module.admin.service;

import com.Booking.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminSystemHealthService {

    private final MongoTemplate mongoTemplate;

    public Map<String, String> getSystemHealth() {
        Map<String, String> health = new HashMap<>();
        
        // MongoDB status
        try {
            mongoTemplate.getDb().runCommand(new org.bson.Document("ping", 1));
            health.put("mongodb", "UP");
        } catch (Exception e) {
            health.put("mongodb", "DOWN (" + e.getMessage() + ")");
        }

        // Application status
        health.put("application", "UP");

        // Notification Service status (Stub)
        health.put("notificationService", "UP (Stub)");

        return health;
    }
}
