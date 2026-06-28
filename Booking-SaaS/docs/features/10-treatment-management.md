# Treatment Management

## Overview
Treatment catalog management for clinics. Treatments represent specific medical procedures or consultations that can be tracked and billed separately from the main service catalog.

## Base URL
- All endpoints are prefixed with `/treatments`
- Requires authentication with SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, or RECEPTIONIST role
- **Headers:** `Authorization: Bearer <accessToken>`

## Endpoints

### POST `/treatments`
Create a new treatment.

**Request Body:**
```json
{
  "clinicId": "clinic-uuid",
  "name": "Root Canal Treatment",
  "category": "ENDODONTICS",
  "description": "Complete root canal procedure",
  "duration": 60,
  "price": 2500.00
}
```

**Validation Rules:**
| Field | Constraint |
|-------|-----------|
| `clinicId` | Required |
| `name` | 2-100 chars, Required |
| `category` | Required, treatment category |
| `description` | Max 500 chars, Optional |
| `duration` | Positive integer (minutes), Required |
| `price` | Positive decimal, Required |

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Treatment created successfully",
  "data": {
    "id": "treatment-uuid",
    "clinicId": "clinic-uuid",
    "name": "Root Canal Treatment",
    "category": "ENDODONTICS",
    "description": "Complete root canal procedure",
    "duration": 60,
    "price": 2500.00,
    "active": true,
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/treatments/{id}`
Get treatment by ID.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Treatment retrieved successfully",
  "data": {
    "id": "treatment-uuid",
    "clinicId": "clinic-uuid",
    "name": "Root Canal Treatment",
    "category": "ENDODONTICS",
    "description": "Complete root canal procedure",
    "duration": 60,
    "price": 2500.00,
    "active": true,
    "createdAt": "2024-06-12T10:00:00",
    "updatedAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/treatments/clinic/{clinicId}`
List treatments by clinic (paginated).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `page` | 0 | Page number |
| `size` | 20 | Page size |
| `sort` | name,asc | Sort field and direction |

### GET `/treatments/clinic/{clinicId}/category/{category}`
List treatments by category (paginated).

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `category` | Treatment category string (e.g., "ENDODONTICS", "ORTHODONTICS", "GENERAL") |

### GET `/treatments/clinic/{clinicId}/search?query=`
Search treatments by name (case-insensitive partial match).

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `query` | String | Yes | Search keyword |

### GET `/treatments/clinic/{clinicId}/active`
List only active treatments (paginated).

### PUT `/treatments/{id}`
Update a treatment.

**Request Body:** Same as POST

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Treatment updated successfully",
  "data": { "...updated treatment object..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### DELETE `/treatments/{id}`
Soft-delete a treatment.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Treatment deleted successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## Internal Implementation (TreatmentService)

### create(request)
1. Validate clinic exists
2. Check name uniqueness within clinic
3. Create Treatment entity with active=true
4. Save to MongoDB
5. Return TreatmentResponse DTO

### getById(id)
1. Find treatment by ID where deleted=false
2. Throw ResourceNotFoundException if not found

### getByClinic(clinicId, pageable)
1. Query treatments by clinicId where deleted=false
2. Return paginated TreatmentResponse DTOs

### getByClinicAndCategory(clinicId, category, pageable)
1. Query treatments by clinicId + category where deleted=false
2. Return paginated results

### searchByName(clinicId, query, pageable)
1. Case-insensitive regex search on name
2. Scoped to clinicId and deleted=false
3. Return paginated results

### getActive(clinicId, pageable)
1. Query treatments by clinicId where active=true and deleted=false
2. Return paginated results

### update(id, request)
1. Find treatment by ID (throw if not found)
2. Update mutable fields
3. Save and return

### softDelete(id)
1. Find treatment by ID (throw if not found)
2. Set deleted=true
3. Save

## Key Files
| File | Description |
|------|-------------|
| `TreatmentController.java` | REST endpoints |
| `TreatmentService.java` | Business logic |
| `TreatmentRepository.java` | MongoDB data access |
| `TreatmentRequest.java` | Request DTO with validation |
| `TreatmentResponse.java` | Response DTO |
| `TreatmentMapper.java` | Entity ↔ DTO mapping |
| `Treatment.java` | MongoDB entity/document |