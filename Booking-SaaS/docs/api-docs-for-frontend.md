# Booking SaaS — Frontend API Docs

## Base URL
- Local: `http://localhost:8080`
- Frontend Dev Server: `http://localhost:5173` (CORS is allowed for this origin)

## Authentication & Authorization

### Token header (JWT Bearer)
For protected endpoints, send:
- `Authorization: Bearer <accessToken>`

### Roles used by backend
- `SUPER_ADMIN`: Platform-wide access.
- `CLINIC_ADMIN`: Full access to clinic-scoped data (staff, patients, appointments, services).
- `DOCTOR`: Access to own availability and clinic-scoped patient/appointment data.
- `RECEPTIONIST`: Access to clinic-scoped patient/appointment management.
- `PATIENT`: (Public Booking) Public access to book appointments.

### Auth endpoints

| Method | Path | Auth | Description | Request Body |
|---|---|---|---|---|
| `POST` | `/auth/login` | Public | Login with email/password | `email`, `password` |
| `POST` | `/auth/refresh` | Public | Refresh access token | `refreshToken` |
| `POST` | `/auth/logout` | Protected | Invalidate current token | - |
| `POST` | `/auth/change-password` | Protected | Update user password | `currentPassword`, `newPassword`, `confirmPassword` |
| `POST` | `/auth/register` | Protected | Create new user (Role: `SUPER_ADMIN`, `CLINIC_ADMIN`, etc) | `firstName`, `lastName`, `email`, `password`, `phone`, `role`, `clinicId` |

#### Auth Request Examples

**Login (`POST /auth/login`)**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Register (`POST /auth/register`)**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "password": "password123",
  "phone": "+919876543210",
  "role": "CLINIC_ADMIN",
  "clinicId": "clinic-uuid"
}
```

#### Auth Response (`ApiResponse<AuthResponse>`)
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbG...",
    "refreshToken": "7da8...",
    "tokenType": "Bearer",
    "expiresIn": 3600,
    "userId": "user-uuid",
    "email": "admin@example.com",
    "role": "CLINIC_ADMIN",
    "clinicId": "clinic-uuid",
    "fullName": "John Doe"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### API Response Envelope (Global)
All endpoints return this structure:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "errors": {
    "fieldName": "Error message"
  },
  "timestamp": "ISO-8601"
}
```

---

# Endpoint Catalog

## 1) Platform Admin (SUPER_ADMIN)
Base: `/admin`

### Clinic Onboarding (`POST /admin/clinics/onboard`)
Atomic creation of a clinic and its first administrator.
- **Request Body**:
```json
{
  "clinicName": "Sunrise Dental",
  "slug": "sunrise-dental",
  "clinicPhone": "+919876543210",
  "clinicEmail": "info@sunrise.com",
  "address": {
    "street": "123 Main St",
    "city": "Mumbai",
    "zip": "400001"
  },
  "description": "Optional description",
  "subscriptionPlan": "STARTER",
  "firstName": "Admin",
  "lastName": "User",
  "adminEmail": "admin@sunrise.com",
  "adminPassword": "password123"
}
```

### User Management
| Method | Path | Description | Query Params |
|---|---|---|---|
| `POST` | `/admin/users` | Create a new Clinic Admin | - |
| `GET` | `/admin/users` | List all users (with filters) | `clinicId`, `role`, `search`, `page`, `size` |
| `PATCH` | `/admin/users/{id}/disable` | Disable user account | - |
| `PATCH` | `/admin/users/{id}/activate` | Activate user account | - |

#### Paginated Response Shape (`ApiResponse<PaginatedResponse<T>>`)
```json
{
  "success": true,
  "message": "Users retrieved",
  "data": {
    "data": [
      { "id": "u1", "firstName": "Jane", "lastName": "Doe", "email": "jane@example.com", "clinicId": "c1", "role": "CLINIC_ADMIN" }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42,
      "totalPages": 3,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

---

## 2) Clinics (SUPER_ADMIN)
Base: `/clinics`

| Method | Path | Description |
|---|---|---|
| `POST` | `/clinics` | Create clinic |
| `GET` | `/clinics` | List all clinics (Paginated) |
| `GET` | `/clinics/{id}` | Get clinic by ID |
| `GET` | `/clinics/slug/{slug}` | Get clinic by slug |
| `PUT` | `/clinics/{id}` | Update clinic |
| `DELETE` | `/clinics/{id}` | Soft-delete |

### Clinic Creation/Update Payload (`POST /clinics` or `PUT /clinics/{id}`)
```json
{
  "clinicName": "Sunrise Dental",
  "slug": "sunrise-dental",
  "email": "info@sunrise.com",
  "phone": "+919876543210",
  "address": "123 Street Name, City",
  "subscriptionPlan": "STARTER"
}
```

### Clinic Constraints
| Field | Constraints |
|---|---|
| `clinicName` | 2-100 chars, Required |
| `slug` | 3-80 chars, Required, Regex: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `email` | Valid email, Required, Unique |
| `phone` | Required, Unique |
| `address` | Required (String or Object) |
| `subscriptionPlan` | Optional (`FREE`, `STARTER`, `PROFESSIONAL`, `ENTERPRISE`) |

---

## 3) Public Booking (Unauthenticated)
Base: `/public`

### Get Clinic Profile
- **Endpoint**: `GET /public/clinics/{slug}`
- **Response Data**:
```json
{
  "id": "uuid",
  "name": "Sunrise Dental",
  "slug": "sunrise-dental",
  "phone": "+919876543210",
  "email": "info@sunrise.com",
  "address": "123 Street Name, City"
}
```

### Get Active Services
- **Endpoint**: `GET /public/clinics/{slug}/services`
- **Response Data**: List of `PublicServiceResponse`
```json
[
  {
    "id": "service-uuid",
    "name": "General Consultation",
    "duration": 30,
    "price": 500.00,
    "description": "Standard checkup"
  }
]
```

### Get Available Slots
- **Endpoint**: `GET /public/clinics/{slug}/slots`
- **Params**: `doctorId` (UUID), `date` (YYYY-MM-DD)
- **Response Data**: List of `TimeSlotResponse`
```json
[
  {
    "startTime": "09:00",
    "endTime": "09:30",
    "status": "AVAILABLE"
  },
  {
    "startTime": "09:30",
    "endTime": "10:00",
    "status": "BOOKED"
  }
]
```

### Book Appointment Publicly
- **Endpoint**: `POST /public/clinics/{slug}/appointments`
- **Request Body**:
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

### Public Booking Response
```json
{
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
}
```

---

## 4) Dashboard Metrics
| Method | Path | Roles | Description |
|---|---|---|---|
| `GET` | `/dashboard/clinic/{clinicId}/metrics` | ALL STAFF | Clinic-specific metrics |
| `GET` | `/admin/dashboard` | SUPER_ADMIN | Platform-wide metrics |

---

## 5) Staff Management (Admin Only)
Base: `/staff/clinics/{clinicId}`

| Method | Path | Roles | Description |
|---|---|---|---|
| `POST` | `/staff/clinics/{clinicId}` | ADMIN | Create staff (Doctor/Receptionist) |
| `GET` | `/staff/clinics/{clinicId}` | ADMIN | List all staff |
| `GET` | `/staff/clinics/{clinicId}/{id}` | ADMIN | Get staff by ID |
| `PUT` | `/staff/clinics/{clinicId}/{id}` | ADMIN | Update staff |
| `DELETE` | `/staff/clinics/{clinicId}/{id}` | ADMIN | Soft-delete |

---

## 6) Patients
Base: `/patients/clinics/{clinicId}`

| Method | Path | Roles |
|---|---|---|
| `POST` | `/patients/clinics/{clinicId}` | ALL STAFF |
| `GET` | `/patients/clinics/{clinicId}` | ALL STAFF |
| `PUT` | `/patients/clinics/{clinicId}/{patientId}` | ALL STAFF |
| `DELETE` | `/patients/clinics/{clinicId}/{patientId}` | ADMIN |

---

## 7) Appointments (Internal)
Base: `/appointments/clinics/{clinicId}`

| Method | Path | Description |
|---|---|---|
| `POST` | `/appointments/clinics/{clinicId}` | Book appointment |
| `GET` | `/appointments/clinics/{clinicId}` | List all (paginated) |
| `PATCH` | `/appointments/clinics/{clinicId}/appointments/{id}/confirm` | Confirm |
| `PATCH` | `/appointments/clinics/{clinicId}/appointments/{id}/cancel` | Cancel |

---

## 8) Services
Base: `/services/clinics/{clinicId}`

| Method | Path | Roles |
|---|---|---|
| `POST` | `/services/clinics/{clinicId}` | ADMIN |
| `GET` | `/services/clinics/{clinicId}` | PUBLIC |
| `PUT` | `/services/clinics/{clinicId}/{id}` | ADMIN |
| `DELETE` | `/services/clinics/{clinicId}/{id}` | ADMIN |

---

## 9) Doctor Availability
Base: `/availability/clinics/{clinicId}/doctors/{doctorId}`

| Method | Path | Roles | Description |
|---|---|---|---|
| `POST` | `.../schedule` | ADMIN | Set weekly schedule |
| `GET` | `.../schedule` | STAFF | Get schedule |
| `GET` | `.../slots?date=YYYY-MM-DD` | STAFF | View slots |
