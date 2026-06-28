package com.Booking.config.websocket;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class WebSocketService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Broadcasts an event to all subscribers of a specific clinic.
     * The frontend should subscribe to /topic/clinic/{clinicId}
     */
    public void broadcastClinicEvent(String clinicId, String eventType, Object data) {
        String destination = "/topic/clinic/" + clinicId;
        Map<String, Object> payload = Map.of(
                "type", eventType,
                "data", data,
                "timestamp", System.currentTimeMillis()
        );
        
        log.debug("Broadcasting websocket event '{}' to clinic '{}'", eventType, clinicId);
        messagingTemplate.convertAndSend(destination, payload);
    }

    /**
     * Sends a direct message to a specific user.
     * The frontend should subscribe to /user/queue/notifications
     */
    public void sendToUser(String userId, String eventType, Object data) {
        String destination = "/queue/notifications";
        Map<String, Object> payload = Map.of(
                "type", eventType,
                "data", data,
                "timestamp", System.currentTimeMillis()
        );
        
        log.debug("Sending websocket event '{}' to user '{}'", eventType, userId);
        messagingTemplate.convertAndSendToUser(userId, destination, payload);
    }
}
