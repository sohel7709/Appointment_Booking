# Notifications

## Overview
Real-time notification system for clinics. Uses WebSocket for pushing live notifications to connected clients. Supports clinic-scoped notification retrieval and read status tracking.

## Base URL
- All REST endpoints are prefixed with `/notifications/clinics/{clinicId}`
- Requires authentication with SUPER_ADMIN or CLINIC_ADMIN role (for listing)
- Mark-as-read available to any authenticated user
- **Headers:** `Authorization: Bearer <accessToken>`

## WebSocket Integration
The booking system uses WebSocket via `WebSocketService` to push real-time notifications when appointments are created, modified, or cancelled. This enables live updates on the frontend without polling.

## Endpoints

### GET `/notifications/clinics/{clinicId}`
Get all notifications for a clinic.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Notifications retrieved",
  "data": [
    {
      "id": "notification-uuid",
      "clinicId": "clinic-uuid",
      "type": "APPOINTMENT_BOOKED",
      "title": "New Appointment",
      "message": "Jane Doe booked a General Consultation at 10:00 on 2024-07-01",
      "data": {
        "appointmentId": "appointment-uuid",
        "patientName": "Jane Doe",
        "appointmentDate": "2024-07-01",
        "startTime": "10:00"
      },
      "read": false,
      "createdAt": "2024-06-12T10:00:00"
    },
    {
      "id": "notification-uuid-2",
      "clinicId": "clinic-uuid",
      "type": "APPOINTMENT_CANCELLED",
      "title": "Appointment Cancelled",
      "message": "John Smith cancelled his Root Canal appointment on 2024-07-02",
      "data": {
        "appointmentId": "appointment-uuid-2",
        "patientName": "John Smith"
      },
      "read": true,
      "createdAt": "2024-06-12T09:30:00"
    }
  ],
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/notifications/clinics/{clinicId}/{id}/read`
Mark a notification as read.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |
| `id` | Notification ID |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Notification marked as read",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## Notification Types
| Type | Description | Triggered By |
|------|-------------|--------------|
| `APPOINTMENT_BOOKED` | New appointment created | Public/Internal booking |
| `APPOINTMENT_CONFIRMED` | Appointment confirmed | Staff confirmation |
| `APPOINTMENT_CANCELLED` | Appointment cancelled | Staff/public cancellation |
| `APPOINTMENT_RESCHEDULED` | Appointment date/time changed | Staff reschedule |
| `APPOINTMENT_COMPLETED` | Appointment marked complete | Staff completion |
| `APPOINTMENT_NO_SHOW` | Patient marked as no-show | Staff action |
| `NEW_PATIENT_REGISTERED` | New patient created | Patient/staff registration |
| `PAYMENT_RECEIVED` | Invoice payment recorded | Staff payment recording |

## WebSocket Implementation (WebSocketService)

### Architecture
```
Frontend ←→ WebSocket ←→ Backend ←→ AppointmentService/PublicBookingService
```

### WebSocket Config
- Endpoint: `/ws` (configurable in `WebSocketConfig.java`)
- Supports STOMP protocol for topic-based messaging
- Clients subscribe to clinic-specific topics (e.g., `/topic/clinic/{clinicId}`)

### Notification Flow (Example: Appointment Booked)
```
1. PublicBookingService.bookAppointment()
   ↓
2. NotificationService.createNotification(clinicId, type, data)
   ↓
3. WebSocketService.sendNotification(clinicId, notification)
   ↓
4. WebSocket message sent to /topic/clinic/{clinicId}
   ↓
5. All connected frontend clients receive the notification
```

## Internal Implementation (NotificationService)

### getClinicNotifications(clinicId)
1. Query NotificationRepository by clinicId
2. Sort by createdAt DESC
3. Return list of Notification entities

### markAsRead(id)
1. Find notification by ID
2. Set read = true
3. Save

### createNotification(clinicId, type, title, message, data)
1. Create Notification entity
2. Save to MongoDB
3. Push via WebSocket

## How Responses Are Sent
The `NotificationController` calls `NotificationService` which returns data from `NotificationRepository`. Results are wrapped in `ApiResponse`.

## Key Files
| File | Description |
|------|-------------|
| `NotificationController.java` | REST endpoints |
| `NotificationService.java` | Business logic |
| `NotificationRepository.java` | MongoDB data access |
| `Notification.java` | MongoDB entity |
| `WebSocketConfig.java` | STOMP WebSocket configuration |
| `WebSocketService.java` | WebSocket message publishing service |