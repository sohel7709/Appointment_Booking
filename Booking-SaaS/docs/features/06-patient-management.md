# Patient Management

## Overview
Manage patient records within clinics. Supports create, read, update, soft-delete operations with search by name or mobile number.

## Base URL
- All endpoints are prefixed with `/patients/clinics/{clinicId}`
- Requires authentication with SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, or RECEPTIONIST role
- Delete restricted to SUPER_ADMIN and CLINIC_ADMIN
- **Headers:** `Authorization: Bearer <accessToken>`

## Endpoints

### POST `/patients/clinics/{clinicId}`
Register a new patient.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |

**Request Body:**
```json
{
  "name": "Jane Doe",
  "mobile": "+919876543210",
  "email": "jane@example.com",
  "gender": "FEMALE",
  "dob": "1995-05-20",
  "notes": "Allergic to penicillin"
}
```

**Validation Rules:**
| Field | Constraint |
|-------|-----------|
| `name` | 2-100 chars, Required |
| `mobile` | Required, Unique within clinic |
| `email` | Valid email, Optional |
| `gender` | MALE / FEMALE / OTHER, Optional |
| `dob` | Must be in the past, Optional |
| `notes` | Max 500 chars, Optional |

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Patient registered successfully",
  "data": {
    "id": "patient-uuid",
    "clinicId": "clinic-uuid",
    "name": "Jane Doe",
    "mobile": "+919876543210",
    "email": "jane@example.com",
    "gender": "FEMALE",
    "dob": "1995-05-20",
    "notes": "Allergic to penicillin",
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/patients/clinics/{clinicId}/{patientId}`
Get patient profile.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Patient retrieved successfully",
  "data": {
    "id": "patient-uuid",
    "clinicId": "clinic-uuid",
    "name": "Jane Doe",
    "mobile": "+919876543210",
    "email": "jane@example.com",
    "gender": "FEMALE",
    "dob": "1995-05-20",
    "notes": "Allergic to penicillin",
    "createdAt": "2024-06-12T10:00:00",
    "updatedAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/patients/clinics/{clinicId}`
List all patients (paginated).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `page` | 0 | Page number |
| `size` | 20 | Page size |
| `sort` | name,asc | Sort field and direction |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Patients retrieved successfully",
  "data": {
    "content": [
      {
        "id": "patient-uuid",
        "clinicId": "clinic-uuid",
        "name": "Jane Doe",
        "mobile": "+919876543210",
        "email": "jane@example.com",
        "gender": "FEMALE",
        "dob": "1995-05-20"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 320,
    "totalPages": 16
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/patients/clinics/{clinicId}/search/name?query=`
Search patients by name (case-insensitive partial match).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `query` | (required) | Name search keyword (e.g., "Aisha") |
| `page` | 0 | Page number |
| `size` | 20 | Page size |

### GET `/patients/clinics/{clinicId}/search/mobile?mobile=`
Search patients by mobile number (partial match).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `mobile` | (required) | Partial or full mobile number (e.g., "98765") |
| `page` | 0 | Page number |
| `size` | 20 | Page size |

**Notes:** Uses compound index on (clinicId, mobile) for efficient querying.

### PUT `/patients/clinics/{clinicId}/{patientId}`
Update patient details.

**Request Body:** Same as POST (name, mobile, email, gender, dob, notes)

**Notes:** clinicId is immutable — cannot be changed.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Patient updated successfully",
  "data": { "...updated patient object..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### DELETE `/patients/clinics/{clinicId}/{patientId}`
Soft-delete a patient. Requires SUPER_ADMIN or CLINIC_ADMIN.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Patient deleted successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## Internal Implementation (PatientService)

### create(clinicId, request)
1. Validate clinic exists
2. Check mobile uniqueness within the clinic
3. Create Patient entity with clinicId, name, mobile, email, gender, dob, notes
4. Save to MongoDB
5. Return PatientResponse DTO

### getById(clinicId, patientId)
1. Find patient by ID where clinicId matches and deleted=false
2. Throw ResourceNotFoundException if not found

### getAll(clinicId, pageable)
1. Query patients by clinicId where deleted=false
2. Return paginated PatientResponse DTOs

### searchByName(clinicId, query, pageable)
1. Case-insensitive regex search on name field
2. Scoped to clinicId and deleted=false
3. Return paginated results

### searchByMobile(clinicId, mobile, pageable)
1. Partial match search on mobile field
2. Uses (clinicId, mobile) compound index for performance
3. Return paginated results

### update(clinicId, patientId, request)
1. Find patient by ID (throw if not found)
2. Validate mobile uniqueness if changed
3. Update mutable fields (name, mobile, email, gender, dob, notes)
4. Save and return

### delete(clinicId, patientId)
1. Find patient by ID (throw if not found)
2. Set deleted = true
3. Save

## Key Files
| File | Description |
|------|-------------|
| `PatientController.java` | REST endpoints |
| `PatientService.java` | Business logic |
| `PatientRepository.java` | MongoDB data access |
| `PatientRequest.java` | Request DTO with validation |
| `PatientResponse.java` | Response DTO |
| `PatientMapper.java` | Entity ↔ DTO mapping |
| `Patient.java` | MongoDB entity/document |