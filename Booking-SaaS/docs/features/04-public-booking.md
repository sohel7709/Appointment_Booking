# Public Booking

## Overview
Unauthenticated public-facing booking system. Allows patients to browse clinic information, view services, check available time slots, and book appointments without logging in.

## Base URL
- All endpoints are prefixed with `/public`
- **No authentication required** — fully public access
- Rate limiting may apply to prevent abuse

## Endpoints

### GET `/public/clinics/{slug}`
Get public clinic profile by slug.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `slug` | Unique clinic URL slug (e.g., "sunrise-dental") |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic retrieved successfully",
  "data": {
    "id": "clinic-uuid",
    "name": "Sunrise Dental",
    "slug": "sunrise-dental",
    "phone": "+919876543210",
    "email": "info@sunrise.com",
    "address": "123 Street Name, Mumbai, 400001",
    "description": "Premium dental care clinic"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

**Error Response (404 Not Found):**
```json
{
  "success": false,
  "message": "Clinic not found with slug: sunrise-dental",
  "errors": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/public/clinics/{slug}/services`
Get active services for a clinic.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `slug` | Unique clinic URL slug |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Services retrieved successfully",
  "data": [
    {
      "id": "service-uuid",
      "name": "General Consultation",
      "duration": 30,
      "price": 500.00,
      "description": "Standard checkup and consultation"
    },
    {
      "id": "service-uuid-2",
      "name": "Root Canal Treatment",
      "duration": 60,
      "price": 2500.00,
      "description": "Root canal procedure"
    }
  ],
  "timestamp": "2024-06-12T10:00:00"
}
```

**Notes:**
- Only returns services that are `active=true` and `deleted=false`
- Internal (staff-only) services are filtered out

### GET `/public/clinics/{slug}/slots`
Get available time slots for a specific doctor on a specific date.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `slug` | Unique clinic URL slug |

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `doctorId` | UUID | Yes | Doctor's user ID |
| `date` | Date (YYYY-MM-DD) | Yes | Date to check availability (today or future) |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Available slots retrieved successfully",
  "data": [
    {
      "startTime": "09:00",
      "endTime": "09:30",
      "status": "AVAILABLE"
    },
    {
      "startTime": "09:30",
      "endTime": "10:00",
      "status": "AVAILABLE"
    },
    {
      "startTime": "10:00",
      "endTime": "10:30",
      "status": "BOOKED"
    },
    {
      "startTime": "11:00",
      "endTime": "11:30",
      "status": "AVAILABLE"
    }
  ],
  "timestamp": "2024-06-12T10:00:00"
}
```

**Notes:**
- Returns empty list if doctor is off-duty, on holiday, or on leave
- Only returns future dates (today or later)
- Slot status: `AVAILABLE` or `BOOKED`

### POST `/public/clinics/{slug}/appointments`
Book an appointment publicly.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `slug` | Unique clinic URL slug |

**Request Body:**
```json
{
  "patientName": "Jane Doe",
  "mobile": "+919998887776",
  "email": "jane@example.com",
  "gender": "FEMALE",
  "dob": "1995-05-20",
  "doctorId": "doctor-uuid",
  "serviceId": "service-uuid",
  "appointmentDate": "2024-07-01",
  "startTime": "10:00",
  "endTime": "10:30",
  "remarks": "Frequent toothache"
}
```

**Field Validation:**
| Field | Constraint |
|-------|-----------|
| `patientName` | 2-100 chars, Required |
| `mobile` | 7-15 digits, optional leading `+`, Required |
| `email` | Valid email format, Optional |
| `gender` | MALE / FEMALE / OTHER, Optional |
| `dob` | Must be in the past, Optional |
| `doctorId` | Required |
| `serviceId` | Required |
| `appointmentDate` | Today or future date, Required |
| `startTime` | Required, format HH:mm |
| `endTime` | Required, format HH:mm |
| `remarks` | Max 1000 chars, Optional |

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Appointment booked successfully",
  "data": {
    "clinicId": "clinic-uuid",
    "clinicSlug": "sunrise-dental",
    "appointment": {
      "id": "appointment-uuid",
      "patientName": "Jane Doe",
      "doctorName": "Dr. Smith",
      "serviceName": "General Consultation",
      "appointmentDate": "2024-07-01",
      "startTime": "10:00",
      "endTime": "10:30",
      "status": "PENDING"
    },
    "notificationTriggered": true
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

**Error Responses:**
- **400 Bad Request:** Validation errors / Slot already booked / Invalid time
- **404 Not Found:** Clinic/Doctor/Service not found
- **409 Conflict:** Slot already booked by another patient

## Booking Flow

```
Patient                   Backend
   |                          |
   |-- GET /clinics/{slug} -->|  (browse clinic info)
   |<-- Clinic data ----------|
   |                          |
   |-- GET /services -------->|  (view available services)
   |<-- Services list --------|
   |                          |
   |-- GET /slots ----------->|  (check availability)
   |<-- Available slots ------|
   |                          |
   |-- POST /appointments --->|  (book appointment)
   |                          |-- Validate slot availability
   |                          |-- Validate no double-booking
   |                          |-- Create patient if new
   |                          |-- Create appointment (PENDING)
   |                          |-- Trigger notification
   |<-- Booking confirmation -|
```

## Internal Implementation (PublicBookingService)

### getClinicBySlug(slug)
1. Find clinic by slug (throw ResourceNotFoundException if not found)
2. Map to PublicClinicResponse DTO

### getServicesByClinicSlug(slug)
1. Find clinic by slug
2. Query services by clinic ID where active=true and deleted=false
3. Map to List<PublicServiceResponse>

### getAvailableSlots(slug, doctorId, date)
1. Find clinic by slug
2. Delegate to SlotService to generate slots for doctor+date
3. Filter to include only AVAILABLE slots from existing slot generation logic

### bookAppointment(slug, request)
1. Find clinic by slug
2. Validate doctor belongs to clinic
3. Validate service belongs to clinic and is active
4. Check slot availability — prevent double booking
5. Find or create patient by mobile+clinic
6. Create appointment with PENDING status
7. Trigger real-time notification via WebSocket
8. Return PublicBookingResponse with confirmation details

## How Responses Are Sent
The `PublicBookingController` calls `PublicBookingService` which performs all business logic. Results are wrapped in `ApiResponse<T>` using `ApiResponse.ok()` or `ApiResponse.created()` factory methods.

## Rate Limiting
The `PublicBookingRateLimitFilter` applies rate limiting to public endpoints to prevent abuse:
- Limits requests per IP address
- Configurable max requests per time window

## Key Files
| File | Description |
|------|-------------|
| `PublicBookingController.java` | REST endpoints |
| `PublicBookingService.java` | Business logic |
| `PublicAppointmentBookingRequest.java` | Request DTO with validation |
| `PublicBookingResponse.java` | Booking confirmation response |
| `PublicClinicResponse.java` | Public clinic profile response |
| `PublicServiceResponse.java` | Public service response |
| `PublicBookingRateLimitFilter.java` | Rate limiting filter |