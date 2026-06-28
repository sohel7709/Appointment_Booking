# Patients Feature

## Overview
The Patients feature manages patient records within clinics. It allows receptionists and clinic admins to create, view, update, and delete patient records, as well as view patient appointment history.

## Pages
- `PatientListPage` (`/receptionist/patients`) - List all patients with search and pagination
- `PatientProfilePage` (`/receptionist/patients/:id`) - View patient details and appointment history

## API Endpoints

### 1. Get All Patients (Paginated)
**GET** `/patients`

**Query Parameters:**
- `page` (number, 0-based) - Page number
- `size` (number) - Page size
- `searchName` (string) - Search by patient name
- `searchMobile` (string) - Search by mobile number

**Response:**
```json
{
  "success": true,
  "message": "Patients retrieved",
  "data": {
    "content": [
      {
        "id": "string",
        "clinicId": "string",
        "name": "string",
        "mobile": "string",
        "email": "string | null",
        "gender": "male | female | other | null",
        "dob": "string | null",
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

### 2. Get Patient By ID
**GET** `/patients/{id}`

**Response:** Single Patient object

### 3. Get Patient Appointments
**GET** `/patients/{patientId}/appointments`

**Response:**
```json
{
  "success": true,
  "message": "Patient appointments retrieved",
  "data": [
    {
      "id": "string",
      "patientId": "string",
      "doctorId": "string",
      "serviceId": "string",
      "date": "string",
      "time": "string",
      "status": "scheduled | completed | cancelled | no_show",
      "notes": "string | null",
      "createdAt": "string (ISO 8601)"
    }
  ]
}
```

### 4. Create Patient
**POST** `/patients`

**Request Body:**
```json
{
  "clinicId": "string",
  "name": "string",
  "mobile": "string",
  "email": "string (optional)",
  "gender": "male | female | other (optional)",
  "dob": "string (optional)",
  "notes": "string (optional)"
}
```

**Response:** Created Patient object

### 5. Update Patient
**PUT** `/patients/{id}`

**Request Body:** Same as Create Patient

**Response:** Updated Patient object

### 6. Delete Patient
**DELETE** `/patients/{id}`

**Response:** No content (204)

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `usePatients(params)` | Query | Get paginated patient list with search filters |
| `usePatient(id)` | Query | Get single patient by ID |
| `usePatientAppointments(patientId)` | Query | Get all appointments for a patient |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useCreatePatient()` | Create new patient record | Invalidates patients list |
| `useUpdatePatient()` | Update patient details | Invalidates patients list + updates cache |
| `useDeletePatient()` | Delete a patient record | Invalidates patients list |

## Types

```typescript
interface Patient {
  id: string
  clinicId: string
  name: string
  mobile: string
  email?: string
  gender?: 'male' | 'female' | 'other'
  dob?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

interface CreatePatientData {
  clinicId: string
  name: string
  mobile: string
  email?: string
  gender?: 'male' | 'female' | 'other'
  dob?: string
  notes?: string
}

interface UpdatePatientData extends CreatePatientData {
  id: string
}

interface PatientAppointment {
  id: string
  patientId: string
  doctorId: string
  serviceId: string
  date: string
  time: string
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show'
  notes?: string
  createdAt: string
}