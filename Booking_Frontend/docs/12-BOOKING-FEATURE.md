# Booking Feature (Public)

## Overview
The Booking feature allows patients to book appointments online through a public-facing interface. Patients can view clinics, select doctors, choose services, pick available time slots, and confirm their booking without needing to log in. The booking flow is step-by-step and guided.

## Pages
- `ClinicBookingPage` (`/:clinicSlug`) - Main public booking page with multi-step flow
- `BookingSuccessPage` (`/:clinicSlug/success`) - Booking confirmation with appointment details

## Booking Flow
1. Patient visits the booking page (`/smile-dental`)
2. Views clinic details — name, logo, address, phone, and **working hours** (displayed per day of week)
3. Selects a doctor from the clinic
4. Views available services for that doctor
5. Selects a service (duration, price displayed)
6. Picks a date → available time slots are loaded
7. Selects a time slot
8. Fills in personal details:
   - **Name** (required)
   - **Email** (required)
   - **Mobile** (required)
   - **Gender** (required — Male/Female/Other)
   - **Notes** (optional)
9. Submits booking → receives confirmation

## Validation
Uses Zod schema for form validation:
```typescript
const bookingSchema = z.object({
  patientName: z.string().min(2, 'Name is required'),
  patientEmail: z.string().email('Valid email is required'),
  patientMobile: z.string().min(10, 'Valid mobile number is required'),
  patientGender: z.enum(['male', 'female', 'other'], { required_error: 'Gender is required' }),
  notes: z.string().optional(),
})
```

## Clinic Info Display
- Clinic name, logo, address, phone shown in header
- **Working hours** displayed below clinic info — shows all 7 days with open/closed status and time ranges
- Days are labeled by full name (Sunday, Monday, etc.)
- Open days shown in green, closed days in red

## API Endpoints

### 1. Get Clinic by Slug (Public)
**GET** `/booking/clinics/{slug}`

**Response:**
```json
{
  "success": true,
  "message": "Clinic retrieved",
  "data": {
    "id": "string",
    "name": "string",
    "slug": "string",
    "address": "string",
    "phone": "string",
    "email": "string",
    "logo": "string (optional)",
    "coverImage": "string (optional)",
    "description": "string (optional)",
    "workingHours": [
      {
        "dayOfWeek": "number (0-6)",
        "isOpen": "boolean",
        "startTime": "string (optional)",
        "endTime": "string (optional)"
      }
    ]
  }
}
```

### 2. Get Doctors for a Clinic (Public)
**GET** `/booking/clinics/{clinicId}/doctors`

**Response:**
```json
{
  "success": true,
  "message": "Doctors retrieved",
  "data": [
    {
      "id": "string",
      "name": "string",
      "specialist": "string (optional)",
      "image": "string (optional)",
      "bio": "string (optional)",
      "experience": "number (optional)",
      "services": [
        {
          "id": "string",
          "name": "string",
          "description": "string (optional)",
          "duration": "number (minutes)",
          "price": "number"
        }
      ]
    }
  ]
}
```

### 3. Get Doctor Services (Public)
**GET** `/booking/doctors/{doctorId}/services`

**Response:**
```json
{
  "success": true,
  "message": "Services retrieved",
  "data": [
    {
      "id": "string",
      "name": "string",
      "description": "string (optional)",
      "duration": "number (minutes)",
      "price": "number"
    }
  ]
}
```

### 4. Get Available Time Slots (Public)
**GET** `/availability/schedule/slots?doctorId={doctorId}&date={date}`

**Query Parameters:**
- `doctorId` (string) - Doctor ID
- `date` (string) - Date to check availability (YYYY-MM-DD)

**Response:**
```json
{
  "success": true,
  "message": "Time slots retrieved",
  "data": [
    {
      "id": "string",
      "time": "string (HH:mm)",
      "isAvailable": "boolean"
    }
  ]
}
```

### 5. Create Booking (Public)
**POST** `/booking`

**Request Body:**
```json
{
  "clinicId": "string",
  "doctorId": "string",
  "serviceId": "string",
  "date": "string (YYYY-MM-DD)",
  "slotId": "string",
  "patientName": "string",
  "patientEmail": "string",
  "patientMobile": "string",
  "notes": "string (optional)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Booking confirmed",
  "data": {
    "id": "string",
    "appointmentId": "string",
    "clinicName": "string",
    "doctorName": "string",
    "serviceName": "string",
    "date": "string",
    "time": "string",
    "patientName": "string",
    "patientEmail": "string",
    "patientMobile": "string",
    "status": "confirmed | pending",
    "createdAt": "string (ISO 8601)"
  }
}
```

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useClinicBySlug(slug)` | Query | Get public clinic info by slug (includes working hours) |
| `useClinicDoctors(clinicId)` | Query | Get doctors available at a clinic |
| `useDoctorServices(doctorId)` | Query | Get services offered by a doctor |
| `useTimeSlots(doctorId, date)` | Query | Get available time slots for doctor on date |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useCreateBooking()` | Submit a new public booking | Invalidates time slots cache |

## Types

```typescript
interface BookingClinic {
  id: string
  name: string
  slug: string
  address: string
  phone: string
  email: string
  logo?: string
  coverImage?: string
  description?: string
  workingHours: WorkingHours[]
}

interface WorkingHours {
  dayOfWeek: number
  isOpen: boolean
  startTime?: string
  endTime?: string
}

interface BookingDoctor {
  id: string
  name: string
  specialist?: string
  image?: string
  bio?: string
  experience?: number
  services: BookingService[]
}

interface BookingService {
  id: string
  name: string
  description?: string
  duration: number
  price: number
}

interface BookingTimeSlot {
  id: string
  time: string
  isAvailable: boolean
}

interface BookingData {
  clinicId: string
  doctorId: string
  serviceId: string
  date: string
  slotId: string
  patientName: string
  patientEmail: string
  patientMobile: string
  notes?: string
}

interface BookingConfirmation {
  id: string
  appointmentId: string
  clinicName: string
  doctorName: string
  serviceName: string
  date: string
  time: string
  patientName: string
  patientEmail: string
  patientMobile: string
  status: 'confirmed' | 'pending'
  createdAt: string
}