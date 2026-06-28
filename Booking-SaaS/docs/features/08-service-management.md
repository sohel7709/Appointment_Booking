# Service Management

## Overview
Manage the catalog of medical/dental services offered by a clinic. Services define what treatments can be booked, their duration, and price.

## Base URL
- All endpoints are prefixed with `/services/clinics/{clinicId}`
- Requires authentication (varies by operation):
  - Create/Update/Delete: SUPER_ADMIN or CLINIC_ADMIN
  - Read/Search: All authenticated staff
- **Headers:** `Authorization: Bearer <accessToken>`

## Endpoints

### POST `/services/clinics/{clinicId}`
Create a new service.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |

**Request Body:**
```json
{
  "name": "General Consultation",
  "duration": 30,
  "price": 500.00,
  "description": "Standard medical checkup and consultation"
}
```

**Validation Rules:**
| Field | Constraint |
|-------|-----------|
| `name` | 2-100 chars, Required, Unique within clinic |
| `duration` | Positive integer (minutes), Required |
| `price` | Positive decimal, Required |
| `description` | Max 500 chars, Optional |

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Service created successfully",
  "data": {
    "id": "service-uuid",
    "clinicId": "clinic-uuid",
    "name": "General Consultation",
    "duration": 30,
    "price": 500.00,
    "description": "Standard medical checkup and consultation",
    "active": true,
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/services/clinics/{clinicId}/{serviceId}`
Get a single service by ID.

### GET `/services/clinics/{clinicId}`
List all services (paginated).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `page` | 0 | Page number |
| `size` | 20 | Page size |
| `sort` | name,asc | Sort field and direction |

### GET `/services/clinics/{clinicId}/status?active=true`
Filter services by active status.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `active` | Boolean | Yes | `true` for active services, `false` for inactive |

### GET `/services/clinics/{clinicId}/search?query=`
Search services by name (case-insensitive partial match).

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `query` | String | Yes | Search keyword (e.g., "canal") |

### PUT `/services/clinics/{clinicId}/{serviceId}`
Update a service.

**Request Body:** Same as POST

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Service updated successfully",
  "data": { "...updated service object..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/services/clinics/{clinicId}/{serviceId}/activate`
Activate a service — makes it available for booking.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Service activated successfully",
  "data": { "...service with active=true..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/services/clinics/{clinicId}/{serviceId}/deactivate`
Deactivate a service — hides it from new bookings.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Service deactivated successfully",
  "data": { "...service with active=false..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### DELETE `/services/clinics/{clinicId}/{serviceId}`
Soft-delete a service (sets deleted=true, active=false).

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Service deleted successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## Internal Implementation (ServiceService)

### create(clinicId, request)
1. Validate clinic exists
2. Validate name uniqueness within the clinic
3. Create Service entity with active=true, deleted=false
4. Save to MongoDB
5. Return ServiceResponse DTO

### getById(clinicId, serviceId)
1. Find service by ID scoped to clinic where deleted=false
2. Throw ResourceNotFoundException if not found

### getAll(clinicId, pageable)
1. Query services by clinicId where deleted=false
2. Return paginated ServiceResponse DTOs

### getByStatus(clinicId, active, pageable)
1. Query services by clinicId + active status (where deleted=false)
2. Return paginated results

### search(clinicId, query, pageable)
1. Case-insensitive regex search on name field
2. Scoped to clinicId and deleted=false
3. Return paginated results

### update(clinicId, serviceId, request)
1. Find service by ID (throw if not found)
2. Validate name uniqueness if changed
3. Update name, duration, price, description
4. Save and return

### activate/deactivate(clinicId, serviceId)
1. Find service by ID (throw if not found)
2. Set active=true or active=false
3. Save and return

### delete(clinicId, serviceId)
1. Find service by ID (throw if not found)
2. Set deleted=true, active=false
3. Save

## Key Files
| File | Description |
|------|-------------|
| `ServiceController.java` | REST endpoints |
| `ServiceService.java` | Business logic |
| `ServiceRepository.java` | MongoDB data access |
| `ServiceRequest.java` | Request DTO with validation |
| `ServiceResponse.java` | Response DTO |
| `ServiceMapper.java` | Entity ↔ DTO mapping |
| `Service.java` | MongoDB entity/document |