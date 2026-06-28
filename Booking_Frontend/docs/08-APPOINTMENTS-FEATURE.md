# Appointments Feature

## Overview
The Appointments feature manages patient appointments within clinics. It includes creating, viewing, updating, confirming, cancelling, completing, rescheduling, and marking appointments as no-show. This feature is used by receptionists, doctors, and clinic admins.

## Pages
- `AppointmentListPage` (`/appointments`) - List all appointments with filters (status, date, doctor), search, and list/calendar view toggle
- `AppointmentDetailPage` (`/appointments/:id`) - View appointment details and perform actions (Confirm, Reschedule, Cancel, Complete, No Show)
- `CreateAppointmentPage` (`/appointments/create`) - Create walk-in or phone booking appointments (Receptionist)
- `CalendarPage` (`/calendar`) - Calendar with Day/Week/Month views, inline appointment creation dialog
- `DoctorAppointmentsPage` (`/doctor/appointments`) - Doctor's view of assigned appointments with Confirm, Complete, Cancel, No Show actions

## API Endpoints

### 1. Get All Appointments (Paginated)
**GET** `/appointments`

**Query Parameters:**
- `page` (number, 0-based) - Page number
- `size` (number) - Page size
- `status` (string, UPPERCASE) - Filter by status (PENDING, CONFIRMED, CANCELLED, COMPLETED, NO_SHOW)
- `doctorId` (string) - Filter by doctor
- `patientId` (string) - Filter by patient
- `date` (string) - Filter by specific date
- `startDate` / `endDate` (string) - Date range filter
- `search` (string) - Search term

**Response:**
```json
{
  "success": true,
  "message": "Appointments retrieved",
  "data": {
    "content": [
      {
        "id": "string",
        "patientId": "string",
        "doctorId": "string",
        "clinicId": "string",
        "date": "string",
        "startTime": "string",
        "endTime": "string",
        "status": "pending | confirmed | cancelled | completed | no_show",
        "type": "checkup | cleaning | filling | extraction | root_canal | crown | whitening | implant | orthodontic | emergency | consultation",
        "notes": "string | null",
        "createdAt": "string (ISO 8601)",
        "updatedAt": "string (ISO 8601)"
      }
    ],
    "number": "number",
    "size": "number",
    "totalElements": "number",
    "totalPages": "number",
    "first": "boolean",
    "last": "boolean"
  }
}
```

### 2. Get Appointment By ID
**GET** `/appointments/{id}`

**Response:** Single Appointment object

### 3. Create Appointment
**POST** `/appointments`

**Request Body:**
```json
{
  "patientId": "string",
  "doctorId": "string",
  "appointmentDate": "string",
  "startTime": "string",
  "endTime": "string",
  "serviceId": "string (maps to type)",
  "remarks": "string (optional, maps to notes)"
}
```

**Note:** The frontend transforms field names before sending:
- `date` → `appointmentDate`
- `type` → `serviceId`
- `notes` → `remarks`

**Response:** Created Appointment object (normalized)

### 4. Update Appointment
**PATCH** `/appointments/{id}`

**Request Body:**
```json
{
  "appointmentDate": "string (optional)",
  "startTime": "string (optional)",
  "endTime": "string (optional)",
  "status": "string (optional, UPPERCASE)",
  "remarks": "string (optional)"
}
```

**Special Status Updates:**
- **Confirm:** `PATCH /appointments/{id}/confirm` (no body)
- **Complete:** `PATCH /appointments/{id}/complete` (no body)
- **Cancel:** `PATCH /appointments/{id}/cancel` (query param: `cancellationReason`)
- **No Show:** `PATCH /appointments/{id}/no-show` (no body)
- **Reschedule:** `PATCH /appointments/{id}/reschedule`

### 5. Confirm Appointment
**PATCH** `/appointments/{id}/confirm`

**Response:** Updated Appointment (status: confirmed)

### 6. Cancel Appointment
**PATCH** `/appointments/{id}/cancel?cancellationReason={reason}`

**Response:** Updated Appointment (status: cancelled)

### 7. Complete Appointment
**PATCH** `/appointments/{id}/complete`

**Response:** Updated Appointment (status: completed)

### 8. Mark No-Show
**PATCH** `/appointments/{id}/no-show`

**Response:** Updated Appointment (status: no_show)

### 9. Reschedule Appointment
**PATCH** `/appointments/{id}/reschedule`

**Request Body:**
```json
{
  "newAppointmentDate": "string",
  "newStartTime": "string",
  "newEndTime": "string"
}
```

**Response:** Updated Appointment object

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useAppointments(params)` | Query | Get paginated appointment list with filters |
| `useAppointment(id)` | Query | Get single appointment by ID |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useCreateAppointment()` | Create new appointment | Invalidates appointments list |
| `useUpdateAppointment()` | Update appointment (handles confirm, no-show, and general updates) | Invalidates appointments list + specific appointment |
| `useCancelAppointment()` | Cancel appointment with optional reason | Invalidates appointments list + specific appointment |
| `useCompleteAppointment()` | Mark appointment as completed | Invalidates appointments list + specific appointment |
| `useRescheduleAppointment()` | Change appointment date/time | Invalidates appointments list + specific appointment |

## Data Normalization

The frontend normalizes appointment data from the backend:

```typescript
const normalizeAppointment = (appointment: any): Appointment => ({
  id: String(appointment.id ?? ''),
  patientId: String(appointment.patientId ?? ''),
  doctorId: String(appointment.doctorId ?? ''),
  clinicId: String(appointment.clinicId ?? ''),
  date: String(appointment.date ?? appointment.appointmentDate ?? ''),
  startTime: String(appointment.startTime ?? ''),
  endTime: String(appointment.endTime ?? ''),
  status: normalizeStatus(appointment.status),
  type: normalizeAppointmentType(appointment.type ?? appointment.serviceName),
  notes: appointment.notes ?? appointment.remarks ?? appointment.cancellationReason,
  createdAt: String(appointment.createdAt ?? ''),
  updatedAt: String(appointment.updatedAt ?? ''),
})
```

Status normalization:
- `no_show` / `no-show` → `no_show`
- Others are lowercased

Type normalization:
- Converts spaces to underscores, lowercases
- Falls back to `consultation` if unknown

## Route Reference

| Route | Page | Access |
|-------|------|--------|
| `/appointments` | AppointmentListPage | Receptionist, Clinic Admin |
| `/appointments/:id` | AppointmentDetailPage | Receptionist, Clinic Admin |
| `/appointments/create` | CreateAppointmentPage | Receptionist, Clinic Admin |
| `/calendar` | CalendarPage | Receptionist, Clinic Admin |
| `/doctor/appointments` | DoctorAppointmentsPage | Doctor |

## Types

```typescript
interface Appointment {
  id: string
  patientId: string
  doctorId: string
  clinicId: string
  date: string
  startTime: string
  endTime: string
  status: AppointmentStatus
  type: AppointmentType
  notes?: string
  createdAt: string
  updatedAt: string
}

type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show'

type AppointmentType =
  | 'checkup' | 'cleaning' | 'filling' | 'extraction' | 'root_canal'
  | 'crown' | 'whitening' | 'implant' | 'orthodontic' | 'emergency' | 'consultation'

interface CreateAppointmentData {
  patientId: string
  doctorId: string
  clinicId: string
  date: string
  startTime: string
  endTime: string
  type: AppointmentType
  notes?: string
}

interface UpdateAppointmentData {
  date?: string
  startTime?: string
  endTime?: string
  status?: AppointmentStatus
  notes?: string
}