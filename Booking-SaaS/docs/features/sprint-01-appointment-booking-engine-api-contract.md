# Sprint 01 — Appointment Booking Engine API Contract (For Frontend)

## Base URL
```
http://localhost:8080
```

---

## PUBLIC APIs (No Authentication Required)

### 1. Get Organization (Clinic) Profile

```
GET /public/organizations/{slug}
```

**Example:** `GET /public/organizations/smile-dental`

**Response:**
```json
{
  "success": true,
  "message": "Organization retrieved successfully",
  "data": {
    "id": "clinic-uuid",
    "name": "Smile Dental Clinic",
    "slug": "smile-dental",
    "phone": "+919876543210",
    "email": "info@smiledental.com",
    "address": "123 Main Street, Mumbai",
    "description": null,
    "doctors": [
      { "id": "DOC001", "name": "Dr. Priya Mehta", "specialization": "General" }
    ],
    "services": [
      { "id": "SER001", "name": "General Consultation", "duration": 30, "price": 500.00, "description": "Standard checkup" }
    ],
    "workingHours": {
      "days": [],
      "holidays": []
    }
  },
  "timestamp": "2026-07-20T10:00:00"
}
```

---

### 2. Get Available Slots (by doctor)

```
GET /public/doctors/{doctorId}/slots?clinicId={clinicId}&date={YYYY-MM-DD}
```

**Example:** `GET /public/doctors/DOC001/slots?clinicId=clinic-uuid&date=2026-07-20`

**Response:**
```json
{
  "success": true,
  "message": "Available slots retrieved successfully",
  "data": [
    { "startTime": "09:00", "endTime": "09:30", "status": "AVAILABLE" },
    { "startTime": "09:30", "endTime": "10:00", "status": "BOOKED" },
    { "startTime": "10:00", "endTime": "10:30", "status": "AVAILABLE" }
  ],
  "timestamp": "2026-07-20T10:00:00"
}
```

---

### 3. Get Available Slots (by clinic slug)

```
GET /public/clinics/{slug}/slots?doctorId={doctorId}&date={YYYY-MM-DD}
```

**Example:** `GET /public/clinics/smile-dental/slots?doctorId=DOC001&date=2026-07-20`

**Response:** Same as above (#2)

---

### 4. Get Active Services

```
GET /public/clinics/{slug}/services
```

**Example:** `GET /public/clinics/smile-dental/services`

**Response:**
```json
{
  "success": true,
  "message": "Services retrieved successfully",
  "data": [
    { "id": "SER001", "name": "General Consultation", "duration": 30, "price": 500.00, "description": "Standard checkup" },
    { "id": "SER002", "name": "Root Canal", "duration": 60, "price": 2500.00, "description": "Root canal procedure" }
  ],
  "timestamp": "2026-07-20T10:00:00"
}
```

---

### 5. BOOK APPOINTMENT (Main Booking API)

```
POST /public/appointments
```

**Request Body:**
```json
{
  "clinicSlug": "smile-dental",
  "doctorId": "DOC001",
  "serviceId": "SER001",
  "patientName": "Rahul Sharma",
  "mobile": "9876543210",
  "gender": "MALE",
  "dob": "1995-05-20",
  "appointmentDate": "2026-07-20",
  "slot": "10:30",
  "remarks": "Tooth pain on lower-right molar"
}
```

| Field | Required | Validation |
|-------|----------|------------|
| `clinicSlug` | Yes | Must match an active clinic |
| `doctorId` | Yes | Must exist |
| `serviceId` | Yes | Must exist and be active |
| `patientName` | Yes | 2-100 characters |
| `mobile` | Yes | 7-15 digits, optional leading `+` |
| `gender` | No | MALE / FEMALE / OTHER |
| `dob` | No | Must be in the past (YYYY-MM-DD) |
| `appointmentDate` | Yes | Today or future (YYYY-MM-DD) |
| `slot` | Yes | Start time in HH:mm format |
| `remarks` | No | Max 1000 characters |

**NOTE:** `endTime` is calculated automatically from service `duration`. You only need to send `slot` (start time).

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Appointment booked successfully",
  "data": {
    "clinicId": "clinic-uuid",
    "clinicSlug": "smile-dental",
    "appointment": {
      "id": "appt-001",
      "clinicId": "clinic-uuid",
      "patientId": "patient-001",
      "patientName": "Rahul Sharma",
      "doctorId": "DOC001",
      "doctorName": "Dr. Priya Mehta",
      "serviceId": "SER001",
      "serviceName": "General Consultation",
      "appointmentType": "ONLINE_BOOKING",
      "appointmentDate": "2026-07-20",
      "startTime": "10:30",
      "endTime": "11:00",
      "durationMinutes": 30,
      "status": "PENDING",
      "remarks": "Tooth pain on lower-right molar",
      "cancellationReason": null,
      "createdAt": "2026-07-20T10:00:00",
      "updatedAt": "2026-07-20T10:00:00"
    },
    "notificationTriggered": true
  },
  "timestamp": "2026-07-20T10:00:00"
}
```

**Error Responses:**
- **400** — Slot already booked / Invalid time / Validation error
- **404** — Clinic/Doctor/Service not found

---

### 6. Legacy Booking (clinic slug in path)

```
POST /public/clinics/{slug}/appointments
```

**Request Body:** Same as #5 (clinicSlug is taken from path, not body)

---

## INTERNAL APIs (Requires Authentication)

**Headers:** `Authorization: Bearer <accessToken>`

**Roles:** `CLINIC_ADMIN`, `DOCTOR`, `RECEPTIONIST`

---

### 7. Book Appointment (Internal — Walk-in / Phone Booking)

```
POST /clinics/{clinicId}/appointments
```

**Request Body:**
```json
{
  "patientId": "patient-001",
  "doctorId": "DOC001",
  "serviceId": "SER001",
  "appointmentType": "WALK_IN",
  "appointmentDate": "2026-07-20",
  "startTime": "14:00",
  "endTime": "14:30",
  "remarks": "Walk-in patient"
}
```

| Field | Required | Notes |
|-------|----------|-------|
| `patientId` | Yes | Existing patient ID |
| `doctorId` | Yes | |
| `serviceId` | Yes | |
| `appointmentType` | No | Defaults to `ONLINE_BOOKING`. Use `WALK_IN` or `PHONE_BOOKING` |
| `appointmentDate` | Yes | YYYY-MM-DD, today or future |
| `startTime` | Yes | HH:mm |
| `endTime` | Yes | HH:mm, must be after startTime |
| `remarks` | No | |

**Success Response (201 Created):** Same shape as the `appointment` object in #5

---

### 8. List Appointments

```
GET /clinics/{clinicId}/appointments?page=0&size=20
GET /clinics/{clinicId}/appointments/date/{date}?page=0&size=50
GET /clinics/{clinicId}/appointments/doctors/{doctorId}
GET /clinics/{clinicId}/appointments/patients/{patientId}
GET /clinics/{clinicId}/appointments/status/{status}
```

Status values: `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`

**Paginated Response:**
```json
{
  "success": true,
  "message": "Appointments retrieved successfully",
  "data": {
    "content": [
      {
        "id": "appt-001",
        "clinicId": "clinic-uuid",
        "patientId": "patient-001",
        "patientName": "Rahul Sharma",
        "doctorId": "DOC001",
        "doctorName": "Dr. Priya Mehta",
        "serviceId": "SER001",
        "serviceName": "General Consultation",
        "appointmentType": "ONLINE_BOOKING",
        "appointmentDate": "2026-07-20",
        "startTime": "10:30",
        "endTime": "11:00",
        "durationMinutes": 30,
        "status": "PENDING",
        "remarks": "Tooth pain",
        "cancellationReason": null,
        "createdAt": "2026-07-20T10:00:00",
        "updatedAt": "2026-07-20T10:00:00"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 150,
    "totalPages": 8
  },
  "timestamp": "2026-07-20T10:00:00"
}
```

---

### 9. Get Appointment by ID

```
GET /clinics/{clinicId}/appointments/{appointmentId}
```

**Response:** Single `appointment` object as above

---

### 10. Confirm Appointment

```
PATCH /clinics/{clinicId}/appointments/{appointmentId}/confirm
```

No body required. Status changes: `PENDING → CONFIRMED`

---

### 11. Cancel Appointment

```
PATCH /clinics/{clinicId}/appointments/{appointmentId}/cancel?cancellationReason=Patient not available
```

Query param `cancellationReason` is optional.

---

### 12. Complete Appointment

```
PATCH /clinics/{clinicId}/appointments/{appointmentId}/complete
```

Requires `DOCTOR` or higher role. Status changes: `CONFIRMED → COMPLETED`

---

### 13. Reschedule Appointment

```
PATCH /clinics/{clinicId}/appointments/{appointmentId}/reschedule
```

**Request Body:**
```json
{
  "newAppointmentDate": "2026-07-21",
  "newStartTime": "11:00",
  "newEndTime": "11:30"
}
```

---

## Enums Reference

### AppointmentType
| Value | Used For |
|-------|----------|
| `ONLINE_BOOKING` | Patient booked via public portal |
| `WALK_IN` | Patient walked in without prior appointment |
| `PHONE_BOOKING` | Staff created appointment over phone |

### AppointmentStatus
| Value | Description |
|-------|-------------|
| `PENDING` | Awaiting confirmation |
| `CONFIRMED` | Confirmed by staff |
| `COMPLETED` | Visit concluded (terminal) |
| `CANCELLED` | Cancelled (terminal) |
| `NO_SHOW` | Patient didn't arrive (terminal) |