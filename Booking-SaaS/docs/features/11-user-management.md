# User Management (Staff)

## Overview
Manage clinic staff users — including doctors, receptionists, and clinic admins. Provides CRUD operations, role filtering, name search, and active status management.

## Base URL
- All endpoints are prefixed with `/users`
- Requires authentication with SUPER_ADMIN or CLINIC_ADMIN role
- **Headers:** `Authorization: Bearer <accessToken>`

## Endpoints

### POST `/users`
Create a new user.

**Request Body:**
```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane.doe@example.com",
  "password": "SecurePass123!",
  "phone": "+919876543210",
  "role": "DOCTOR",
  "clinicId": "clinic-uuid"
}
```

**Validation Rules:**
| Field | Constraint |
|-------|-----------|
| `firstName` | 2-50 chars, Required |
| `lastName` | 2-50 chars, Required |
| `email` | Valid email, Required, Unique |
| `password` | Min 8 chars, Required |
| `phone` | Required, Unique |
| `role` | Must be valid Role (DOCTOR, RECEPTIONIST, CLINIC_ADMIN) |
| `clinicId` | Required for non-SUPER_ADMIN roles |

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "user-uuid",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "role": "DOCTOR",
    "clinicId": "clinic-uuid",
    "active": true,
    "createdAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/users/{id}`
Get user by ID.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "id": "user-uuid",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "role": "DOCTOR",
    "clinicId": "clinic-uuid",
    "active": true,
    "createdAt": "2024-06-12T10:00:00",
    "updatedAt": "2024-06-12T10:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/users/clinic/{clinicId}`
List users by clinic (paginated).

**Query Parameters:**
| Param | Default | Description |
|-------|---------|-------------|
| `page` | 0 | Page number |
| `size` | 20 | Page size |
| `sort` | createdAt,desc | Sort field and direction |

### GET `/users/clinic/{clinicId}/role/{role}`
List users by clinic and role (paginated).

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `role` | Role enum (DOCTOR, RECEPTIONIST, CLINIC_ADMIN) |

### GET `/users/clinic/{clinicId}/search?query=`
Search users by name (case-insensitive partial match).

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `query` | String | Yes | Search keyword for first name or last name |

### PUT `/users/{id}`
Update a user.

**Request Body:** Same as POST (all fields updatable)

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User updated successfully",
  "data": { "...updated user object..." },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PATCH `/users/{id}/toggle-active?active=`
Activate or deactivate a user.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `active` | Boolean | Yes | `true` to activate, `false` to deactivate |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User status updated successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

### DELETE `/users/{id}`
Soft-delete a user.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User deleted successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## Role-Specific Endpoints (Staff Management)

### POST `/staff/clinics/{clinicId}`
Create staff (Doctor or Receptionist). Accessible to CLINIC_ADMIN.

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Smith",
  "email": "dr.smith@clinic.com",
  "password": "DocPass123!",
  "phone": "+919876543210",
  "role": "DOCTOR",
  "specialization": "General Dentistry"
}
```

### GET `/staff/clinics/{clinicId}`
List all staff members for a clinic.

### GET `/staff/clinics/{clinicId}/{id}`
Get staff member by ID.

### PUT `/staff/clinics/{clinicId}/{id}`
Update staff member details.

### DELETE `/staff/clinics/{clinicId}/{id}`
Soft-delete a staff member.

## Internal Implementation (UserService)

### create(request)
1. Validate role is valid and permissions allow creating this role
2. Validate email uniqueness
3. Validate phone uniqueness
4. Hash password with bcrypt
5. Create User entity with active=true
6. Save to MongoDB
7. Return UserResponse DTO (password excluded)

### getByClinic(clinicId, pageable)
1. Query users by clinicId where deleted=false
2. Return paginated UserResponse DTOs

### getByClinicAndRole(clinicId, role, pageable)
1. Query users by clinicId + role where deleted=false
2. Return paginated results

### searchByName(clinicId, query, pageable)
1. Case-insensitive regex search on firstName or lastName
2. Scoped to clinicId and deleted=false
3. Return paginated results

### toggleActive(id, active)
1. Find user by ID (throw if not found)
2. Set active flag
3. Save

### softDelete(id)
1. Find user by ID (throw if not found)
2. Set deleted=true
3. Save

## Key Files
| File | Description |
|------|-------------|
| `UserController.java` | REST endpoints for user management |
| `UserService.java` | Business logic |
| `UserRepository.java` | MongoDB data access |
| `UserRequest.java` | Request DTO with validation |
| `UserResponse.java` | Response DTO |
| `UserMapper.java` | Entity ↔ DTO mapping |
| `User.java` | MongoDB entity/document |
| `StaffResponse.java` | Staff-specific response DTO |
| `Role.java` | Role enum |