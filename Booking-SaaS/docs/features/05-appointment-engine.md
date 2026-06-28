# Appointment Engine

## Overview
Core appointment management system for clinic staff. Handles booking, confirmation, rescheduling, cancellation, completion, and no-show tracking. All appointment operations are clinic-scoped for multi-tenant isolation.

## Base URL
- All endpoints are prefixed with `/clinics/{clinicId}/appointments`
- Requires authentication with SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, or RECEPTIONIST role
- **Headers:** `Authorization: Bearer <accessToken>`

## Appointment Status Lifecycle

```
PENDING ──► CONFIRMED ──► COMPLETED
  │                        ▲
  ├──► CANCELLED           │
  └──► NO_SHOW ────────────┘
```

| Status | Description |
|--------|-------------|
| `PENDING` | Initial state — awaiting confirmation |
| `CONFIRMED` | Confirmed by clinic staff |
| `COMPLETED` | Patient visited and appointment fulfilled (terminal) |
| `CANCELLED` | Appointment cancelled (terminal) |
| `NO_SHOW` | Patient did not arrive (terminal) |

## Endpoints

### POST `/clinics/{clinicId}/appointments`
Book a new appointment.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |

**Request Body:**
```json
{
  "patientId": "patient-uuid",
  "doctorId": "doctor-uuid",
  "serviceId": "service-uuid",
  "appointmentDate": "2024-07-01",
  "startTime": "10:00",
  "endTime": "10:30",
  "remarks": "Follow-up checkup",
  "status": "PENDING"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Appointment booked successfully",
  "data": {
    "id": "appointment-uuid",
    "clinicId": "clinic-uuid",
    "patientId": "patient-uuid",
    "patientName": "Jane Doe",
    "doctorId": "doctor-uuid",
    "doctorName": "Dr. Smith",
    "serviceId": "service-uuid",
    "serviceName": "General Consultation",
    "appointmentDate": "2024-07-01",
    "startTime": "10:00",
    "endTime": "10:30",
    "status": "PENDING",
    "remarks": "Follow-up checkup",
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/clinics/{clinicId}/appointments/{appointmentId}`
Get appointment by ID.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Appointment retrieved successfully",
  "data": {
    "id": "appointment-uuid",
    "clinicId": "clinic-uuid",
    "patientId": "patient-uuid",
    "patientName": "Jane Doe",
    "doctorId": "doctor-uuid",
    "doctorName": "Dr. Smith",
    "serviceId": "service-uuid",
    "serviceName": "General Consultation",
    "appointmentDate": "2024-07-01",
    "startTime": "10:00",
    "endTime": "10:30",
    "status": "CONFIRMED",
    "remarks": "Follow-up checkup",
    "cancellationReason": null,
    "createdAt": "2024-06-12T10:00:00",
    "updatedAt": "2024-06-12T11:30:00"
  },
  "timestamp": "2024-06-12T11:30:00"
}
```

### GET `/clinics/{clinicId}/appointments`
List appointments by clinic (paginated).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `page` | 0 | Page number |
| `size` | 20 | Page size |
| `sort` | appointmentDate,desc | Sort field and direction |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Appointments retrieved successfully",
  "data": {
    "content": [
      {
        "id": "appointment-uuid",
        "clinicId": "clinic-uuid",
        "patientName": "Jane Doe",
        "doctorName": "Dr. Smith",
        "serviceName": "General Consultation",
        "appointmentDate": "2024-07-01",
        "startTime": "10:00",
        "endTime": "10:30",
        "status": "PENDING"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 150,
    "totalPages": 8
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/clinics/{clinicId}/appointments/patients/{patientId}`
List appointments by patient.

### GET `/clinics/{clinicId}/appointments/doctors/{doctorId}`
List appointments by doctor.

### GET `/clinics/{clinicId}/appointments/date/{date}`
List appointments by specific date. Date format: YYYY-MM-DD.

**Default Page Size:** 50, sorted by startTime ASC

### GET `/clinics/{clinicId}/appointments/status/{status}`
List appointments by status.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `status` | AppointmentStatus enum (PENDING, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW) |

### PATCH `/clinics/{clinicId}/appointments/{appointmentId}/confirm`
Confirm a PENDING appointment → changes status to CONFIRMED.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Appointment confirmed successfully",
  "data": { "...appointment with status CONFIRMED..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/clinics/{clinicId}/appointments/{appointmentId}/reschedule`
Reschedule an appointment — updates date/time with slot re-validation.

**Request Body:**
```json
{
  "newDate": "2024-07-02",
  "newStartTime": "14:00",
  "newEndTime": "14:30",
  "reason": "Patient requested time change"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Appointment rescheduled successfully",
  "data": { "...updated appointment..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/clinics/{clinicId}/appointments/{appointmentId}/cancel`
Cancel an appointment with optional reason.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `cancellationReason` | String | No | Reason for cancellation |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Appointment cancelled successfully",
  "data": { "...appointment with status CANCELLED..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/clinics/{clinicId}/appointments/{appointmentId}/complete`
Complete an appointment → terminal state. Requires SUPER_ADMIN, CLINIC_ADMIN, or DOCTOR role.

### PATCH `/clinics/{clinicId}/appointments/{appointmentId}/no-show`
Mark appointment as no-show → terminal state.

## Internal Implementation (AppointmentService)

### book(clinicId, request)
1. Validate patient exists and belongs to clinic
2. Validate doctor exists and belongs to clinic
3. Validate service exists, belongs to clinic, and is active
4. Check slot availability — no overlapping appointments for same doctor+date+time
5. Create Appointment entity with PENDING status
6. Send real-time notification via WebSocket
7. Return AppointmentResponse DTO

### confirm(clinicId, appointmentId)
1. Verify appointment exists and belongs to clinic
2. Verify current status is PENDING (throw BadRequestException otherwise)
3. Set status to CONFIRMED
4. Save and return

### reschedule(clinicId, appointmentId, request)
1. Verify appointment exists and belongs to clinic
2. Check new slot availability (prevent double booking)
3. Update date, startTime, endTime
4. Add reschedule history note
5. Save and return

### cancel(clinicId, appointmentId, reason)
1. Verify appointment exists and belongs to clinic
2. Verify not already in terminal state (COMPLETED, CANCELLED, NO_SHOW)
3. Set status to CANCELLED with optional reason
4. Save and return

### complete(clinicId, appointmentId)
1. Verify appointment exists and belongs to clinic
2. Verify status is CONFIRMED (throw BadRequestException otherwise)
3. Set status to COMPLETED
4. Save and return

### markNoShow(clinicId, appointmentId)
1. Verify appointment exists and belongs to clinic
2. Verify status is CONFIRMED or PENDING
3. Set status to NO_SHOW
4. Save and return

## Key Files
| File | Description |
|------|-------------|
| `AppointmentController.java` | REST endpoints |
| `AppointmentService.java` | Business logic |
| `AppointmentRepository.java` | MongoDB data access |
| `AppointmentRequest.java` | Request DTO |
| `AppointmentResponse.java` | Response DTO |
| `RescheduleRequest.java` | Reschedule request DTO |
| `Appointment.java` | MongoDB entity/document |
| `AppointmentStatus.java` | Status enum |