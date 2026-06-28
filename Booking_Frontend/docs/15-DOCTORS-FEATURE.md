# Doctors Feature

## Overview
The Doctors feature provides listing and detail views of doctors across the system. It is used in multiple contexts: public-facing doctor listings, doctor selection within the booking flow, doctor-specific appointment management, and internal dashboards.

## Pages
- `DoctorsPage` (`/doctors`) - Public page listing all doctors
- Doctor listing appears in booking flow (clinic > doctors)
- Doctor details appear in Appointment workflows
- `DoctorDashboard` (`/doctor/dashboard`) - Doctor's personal dashboard with stats and schedule overview
- `DoctorAppointmentsPage` (`/doctor/appointments`) - Doctor's personal appointment list with Confirm, Complete, Cancel, No Show actions
- `AvailabilityPage` (`/availability`) - Doctor's availability/schedule management

## DoctorAppointmentsPage
Located at `/doctor/appointments`, this page allows doctors to:
- View all their assigned appointments in a paginated table
- **Search** appointments by patient name
- **Filter** by status (Pending, Confirmed, Completed, Cancelled, No Show)
- **Filter** by date
- Perform actions directly from the table:
  - **Confirm** (pending → confirmed)
  - **Complete** (confirmed → completed)
  - **Cancel** (pending or confirmed → cancelled)
  - **No Show** (pending or confirmed → no_show)
- See status badges with color coding
- View appointment date/time, patient ID, type, and status

## API Endpoints

### 1. Get All Doctors (Paginated)
**GET** `/doctors`

**Query Parameters:**
- `page` (number) - Page number
- `limit` (number) - Page size
- `specialization` (string) - Filter by specialization
- `clinicId` (string) - Filter by clinic

**Response:**
```json
{
  "success": true,
  "message": "Doctors retrieved",
  "data": {
    "data": [
      {
        "id": "string",
        "email": "string",
        "firstName": "string",
        "lastName": "string",
        "role": "doctor",
        "phone": "string | null",
        "avatar": "string | null",
        "clinicId": "string | null",
        "isActive": "boolean",
        "specialization": "string | null",
        "qualification": "string | null",
        "experience": "number | null",
        "bio": "string | null",
        "availableSlots": [
          {
            "id": "string",
            "startTime": "string",
            "endTime": "string",
            "dayOfWeek": "number"
          }
        ],
        "createdAt": "string (ISO 8601)",
        "updatedAt": "string (ISO 8601)"
      }
    ],
    "pagination": {
      "page": "number",
      "limit": "number",
      "total": "number",
      "totalPages": "number",
      "hasNextPage": "boolean",
      "hasPrevPage": "boolean"
    }
  }
}
```

### 2. Get Doctor By ID
**GET** `/doctors/{id}`

**Response:** Single Doctor object

### 3. Get Doctor Schedule
**GET** `/doctors/{id}/schedule`

**Response:**
```json
{
  "success": true,
  "message": "Doctor schedule retrieved",
  "data": [
    {
      "id": "string",
      "startTime": "string",
      "endTime": "string",
      "dayOfWeek": "number"
    }
  ]
}
```

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useDoctors(params)` | Query | Get paginated list of doctors with optional specialization/clinic filter |
| `useDoctor(id)` | Query | Get single doctor by ID |
| `useDoctorSchedule(id)` | Query | Get weekly schedule/time slots for a doctor |

### Appointment Hooks (used by DoctorAppointmentsPage)
| Hook | Type | Purpose |
|------|------|---------|
| `useAppointments(params)` | Query | Get doctor's assigned appointments with filters (doctorId auto-set) |
| `useUpdateAppointment()` | Mutation | Update appointment status (confirm, no-show) |
| `useCancelAppointment()` | Mutation | Cancel an appointment |
| `useCompleteAppointment()` | Mutation | Mark appointment as completed |

## Sidebar Navigation (Doctor Role)
```
├── Dashboard           → /doctor/dashboard
├── Appointments        → /doctor/appointments
├── Availability        → /availability
├── Patients            → /doctor/patients
└── Settings            → /settings
```

## Types

```typescript
interface Doctor extends User {
  role: 'doctor'
  specialization?: string
  qualification?: string
  experience?: number
  bio?: string
  availableSlots?: TimeSlot[]
}

interface TimeSlot {
  id: string
  startTime: string
  endTime: string
  dayOfWeek: number
}
```

## Usage By Feature

- **Public Pages:** `DoctorsPage` displays all doctors filtered by specialization
- **Booking:** `useClinicDoctors(clinicId)` from Booking feature shows doctors for a specific clinic
- **Appointments:** Doctor is selected when creating/editing appointments
- **Doctor's Own View:** `DoctorAppointmentsPage` shows only that doctor's appointments with full management actions
- **Dashboard:** Doctor-specific dashboard shows filtered metrics
- **Calendar:** `CalendarPage` supports doctor role with pre-filled doctorId