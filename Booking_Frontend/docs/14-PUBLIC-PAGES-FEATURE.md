# Public Pages Feature

## Overview
The Public Pages feature includes all customer-facing informational pages that don't require authentication, plus the public booking flow. These pages provide general information about the clinic platform and allow patients to book appointments.

## Pages

### 1. HomePage (`/`)
The landing/home page of the application. Redirects to login (no public home website currently).

### 2. AboutPage (`/about`)
Information about the clinic platform, its mission, team, and values.

### 3. ServicesPage (`/services`)
Lists available services and treatments offered by clinics. Provides general information about medical procedures.

### 4. DoctorsPage (`/doctors`)
Lists doctors available across clinics. Shows doctor profiles, specializations, and experience.

### 5. ContactPage (`/contact`)
Contact information, location details, and optionally a contact form.

### 6. ClinicBookingPage (`/:clinicSlug`)
**Main public booking page** — Multi-step guided booking flow:
- Step 1: View clinic info (name, logo, address, phone, **working hours**)
- Step 2: Select a doctor
- Step 3: Select a service (with duration and price)
- Step 4: Pick a date from calendar
- Step 5: Choose a time slot
- Step 6: Fill in patient info form
  - Full Name (required)
  - Email (required)
  - Mobile (required)
  - **Gender** (required — Male/Female/Other)
  - Notes (optional)
- Step 7: Confirm booking

### 7. BookingSuccessPage (`/:clinicSlug/success`)
Confirmation page after successful booking. Shows:
- Appointment number
- Clinic name
- Doctor name
- Service name
- Date and time
- Patient information (name, email, mobile)

### 8. NotFoundPage (`/404`)
Custom 404 error page displayed when a route is not found.

### 9. ForbiddenPage (`/403`)
Page displayed when a user tries to access a route they don't have permission for.

### 10. InternalServerErrorPage (`/500`)
Page displayed when a server error occurs.

## Frontend Hooks Used

| Hook | Purpose |
|------|---------|
| `useDoctors(params)` | Fetch doctors with optional specialization filter for public doctor listing |
| `useServices(params)` | Fetch services for public service listing |
| `useClinics(params)` | Fetch clinics for public clinic information |
| `useClinicBySlug(slug)` | Get public clinic info by slug (includes working hours) |
| `useClinicDoctors(clinicId)` | Get doctors available at a clinic for booking |
| `useDoctorServices(doctorId)` | Get services offered by a doctor for booking |
| `useTimeSlots(doctorId, date)` | Get available time slots for a doctor on a date |
| `useCreateBooking()` | Submit new public booking |

## Validation
The ClinicBookingPage uses Zod for form validation with this schema:
```typescript
const bookingSchema = z.object({
  patientName: z.string().min(2, 'Name is required'),
  patientEmail: z.string().email('Valid email is required'),
  patientMobile: z.string().min(10, 'Valid mobile number is required'),
  patientGender: z.enum(['male', 'female', 'other'], { required_error: 'Gender is required' }),
  notes: z.string().optional(),
})
```

## Key Features Added in Sprint 01
- **Gender field** in booking form (Male/Female/Other)
- **Working hours display** on clinic header showing all 7 days with open/closed status
- **Calendar date picker** with month navigation
- **Slot grid** for time selection
- **Booking summary** card before confirmation
- **Loading states** (Skeleton components)
- **Error states** (API errors, validation errors)
- **Empty states** (No doctors, no services, no slots)

## Layout
All public pages use the `PublicLayout` component which provides:
- Navigation bar with logo and links
- Footer with site information
- Responsive design suitable for all devices

## Route Reference
| Route | Page | Access |
|-------|------|--------|
| `/` | HomePage | Public (redirects to login) |
| `/about` | AboutPage | Public |
| `/services` | ServicesPage | Public |
| `/doctors` | DoctorsPage | Public |
| `/contact` | ContactPage | Public |
| `/:clinicSlug` | ClinicBookingPage | Public |
| `/:clinicSlug/success` | BookingSuccessPage | Public |
| `/login` | LoginPage | Public |
| `/register` | RegisterPage | Public |
| `/forgot-password` | ForgotPasswordPage | Public |
| `/404` | NotFoundPage | Public |
| `/403` | ForbiddenPage | Public |
| `/500` | InternalServerErrorPage | Public |