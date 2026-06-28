# Clinic Management

## Overview
Manage clinic profiles, lifecycle, and subscription plans. Clinics are the core tenant entity in this multi-tenant SaaS platform.

## Base URL
- All endpoints are prefixed with `/clinics`
- Requires authentication with SUPER_ADMIN or CLINIC_ADMIN role
- **Headers:** `Authorization: Bearer <accessToken>`

## Clinic Lifecycle States (ClinicStatus)
| Status | Description |
|--------|-------------|
| `PENDING_VERIFICATION` | Initial state after creation — awaiting approval |
| `ACTIVE` | Fully operational — can accept bookings and appointments |
| `SUSPENDED` | Temporarily suspended — new bookings prevented |
| `DELETED` | Soft-deleted — data retained for audit |

## Endpoints

### POST `/clinics`
Create a new clinic. Requires SUPER_ADMIN role.

**Request Body:**
```json
{
  "clinicName": "Sunrise Dental",
  "slug": "sunrise-dental",
  "email": "info@sunrise.com",
  "phone": "+919876543210",
  "address": "123 Street Name, Mumbai, 400001",
  "subscriptionPlan": "STARTER"
}
```

**Validation Rules:**
| Field | Constraint |
|-------|-----------|
| `clinicName` | 2-100 chars, Required |
| `slug` | 3-80 chars, Required, Regex: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, Unique |
| `email` | Valid email, Required, Unique |
| `phone` | Required, Unique |
| `address` | Required (String or Object) |
| `subscriptionPlan` | Optional (FREE, STARTER, PROFESSIONAL, ENTERPRISE) |

**Error Responses:**
- **409 Conflict:** "Slug already exists" / "Email already in use" / "Phone already in use"
- **400 Bad Request:** Validation errors

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Clinic created successfully",
  "data": {
    "id": "clinic-uuid",
    "clinicName": "Sunrise Dental",
    "slug": "sunrise-dental",
    "email": "info@sunrise.com",
    "phone": "+919876543210",
    "address": "123 Street Name, Mumbai, 400001",
    "subscriptionPlan": "STARTER",
    "status": "PENDING_VERIFICATION",
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/clinics`
List all clinics with pagination.

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `page` | 0 | Page number |
| `size` | 20 | Page size |
| `sort` | createdAt,desc | Sort field and direction |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinics retrieved",
  "data": {
    "content": [
      {
        "id": "clinic-uuid",
        "clinicName": "Sunrise Dental",
        "slug": "sunrise-dental",
        "email": "info@sunrise.com",
        "phone": "+919876543210",
        "address": "123 Street Name, Mumbai, 400001",
        "subscriptionPlan": "STARTER",
        "status": "ACTIVE",
        "createdAt": "2024-06-12T10:00:00",
        "updatedAt": "2024-06-12T10:00:00"
      }
    ],
    "page": 0,
    "size": 20,
    "totalElements": 25,
    "totalPages": 2
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/clinics/{id}`
Get clinic by MongoDB ID.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic retrieved",
  "data": {
    "id": "clinic-uuid",
    "clinicName": "Sunrise Dental",
    "slug": "sunrise-dental",
    "email": "info@sunrise.com",
    "phone": "+919876543210",
    "address": "123 Street Name, Mumbai, 400001",
    "subscriptionPlan": "STARTER",
    "status": "ACTIVE",
    "createdAt": "2024-06-12T10:00:00",
    "updatedAt": "2024-06-12T10:00:00",
    "trialEndDate": "2024-07-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/clinics/slug/{slug}`
Get clinic by URL slug.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic retrieved",
  "data": {
    "id": "clinic-uuid",
    "clinicName": "Sunrise Dental",
    "slug": "sunrise-dental",
    "email": "info@sunrise.com",
    "phone": "+919876543210",
    "address": "123 Street Name, Mumbai, 400001",
    "subscriptionPlan": "STARTER",
    "status": "ACTIVE",
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/clinics/status/{status}`
Filter clinics by status (paginated).

| Param | Default | Description |
|-------|---------|-------------|
| `status` | (path) | ClinicStatus enum value |
| `page` | 0 | Page number |
| `size` | 20 | Page size |

### GET `/clinics/search?name=`
Search clinics by name (case-insensitive partial match).

| Param | Default | Description |
|-------|---------|-------------|
| `name` | (required) | Search term |
| `page` | 0 | Page number |
| `size` | 20 | Page size |

### PUT `/clinics/{id}`
Update clinic details.

**Request Body:** Same as POST `/clinics`

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic updated successfully",
  "data": { "...updated clinic object..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/clinics/{id}/activate`
Activate a clinic — changes status to ACTIVE.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic activated successfully",
  "data": { "...clinic with status ACTIVE..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/clinics/{id}/suspend`
Suspend a clinic — changes status to SUSPENDED.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic suspended successfully",
  "data": { "...clinic with status SUSPENDED..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/clinics/{id}/deactivate`
Deactivate a clinic — changes status to SUSPENDED.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic deactivated successfully",
  "data": { "...clinic object..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/clinics/{id}/plan?plan=STARTER`
Update clinic subscription plan. Requires SUPER_ADMIN.

| Param | Type | Description |
|-------|------|-------------|
| `plan` | String | Subscription plan (FREE, STARTER, PROFESSIONAL, ENTERPRISE) |

### PATCH `/clinics/{id}/extend-trial?days=30`
Extend clinic trial period. Requires SUPER_ADMIN.

| Param | Type | Description |
|-------|------|-------------|
| `days` | Integer | Number of days to add to trial period |

### DELETE `/clinics/{id}`
Soft-delete a clinic — marks as deleted (does not remove from database).

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Clinic deleted successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## How Responses Are Sent
The `ClinicController` delegates to `ClinicService` which handles:
1. Validation (slug uniqueness, email uniqueness, phone uniqueness)
2. Entity creation/update with status management
3. Soft-delete logic (sets deleted flag, does not remove document)
4. Pagination via Spring Data Pageable
5. Status transitions with business rule validation

The service returns `ClinicResponse` DTOs wrapped in `ApiResponse`.

## Internal Implementation (ClinicService)

### Create Flow
1. Check slug uniqueness → if exists, throw DuplicateResourceException
2. Check email uniqueness → if exists, throw DuplicateResourceException
3. Check phone uniqueness → if exists, throw DuplicateResourceException
4. Create Clinic entity with PENDING_VERIFICATION status
5. Save to MongoDB
6. Return ClinicResponse DTO

### Soft-Delete Flow
1. Find clinic by ID (throw ResourceNotFoundException if not found)
2. Set deleted = true
3. Save clinic
4. No DTO returned (Void)

### Status Transition Rules
- PENDING_VERIFICATION → ACTIVE (activate)
- ACTIVE → SUSPENDED (suspend/deactivate)
- SUSPENDED → ACTIVE (activate)
- DELETED clinics cannot be modified

## Key Files
| File | Description |
|------|-------------|
| `ClinicController.java` | REST endpoints |
| `ClinicService.java` | Business logic |
| `ClinicRepository.java` | MongoDB data access |
| `ClinicRequest.java` | Request DTO with validation |
| `ClinicResponse.java` | Response DTO |
| `ClinicMapper.java` | Entity ↔ DTO mapping |
| `Clinic.java` | MongoDB entity/document |
| `ClinicStatus.java` | Status enum |