# Staff Feature

## Overview
The Staff feature allows Clinic Admin users to manage staff members (doctors, receptionists) within their clinic. It supports CRUD operations, activation/deactivation, role-based filtering, and search.

## Pages
- `StaffListPage` (`/clinic-admin/staff`) - List all staff members with search, role filter, status filter
- `CreateStaffPage` (`/clinic-admin/staff/new`) - Create a new staff member
- `EditStaffPage` (`/clinic-admin/staff/:id/edit`) - Edit an existing staff member

## API Endpoints

### 1. Get All Staff (Paginated)
**GET** `/staff`

**Query Parameters:**
- `page` (number, 0-based) - Page number
- `size` (number) - Page size
- `search` (string) - Search by name/email
- `role` (string) - Filter by role
- `isActive` (boolean) - Filter by active status

**Response (Spring Page format):**
```json
{
  "success": true,
  "message": "Staff retrieved",
  "data": {
    "content": [
      {
        "id": "string",
        "email": "string",
        "firstName": "string",
        "lastName": "string",
        "role": "string (e.g., doctor, receptionist)",
        "phone": "string | null",
        "avatar": "string | null",
        "clinicId": "string",
        "isActive": "boolean",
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

### 2. Get Staff Member By ID
**GET** `/staff/{id}`

**Response:** Single StaffMember object

### 3. Create Staff Member
**POST** `/staff`

**Request Body:**
```json
{
  "email": "string",
  "firstName": "string",
  "lastName": "string",
  "role": "string (e.g., doctor, receptionist)",
  "phone": "string (optional)",
  "clinicId": "string (optional)",
  "password": "string (optional)"
}
```

**Response:** Created StaffMember object

### 4. Update Staff Member
**PUT** `/staff/{id}`

**Request Body:**
```json
{
  "email": "string",
  "firstName": "string",
  "lastName": "string",
  "role": "string",
  "phone": "string (optional)",
  "clinicId": "string (optional)"
}
```

**Response:** Updated StaffMember object

### 5. Activate/Deactivate Staff
**PATCH** `/staff/{id}`

**Request Body:**
```json
{
  "isActive": "boolean"
}
```

**Response:** Updated StaffMember object

### 6. Delete Staff Member
**DELETE** `/staff/{id}`

**Response:** No content (204)

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useStaff(params)` | Query | Get paginated staff list with search/role/status filters |
| `useStaffMember(id)` | Query | Get single staff member by ID |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useCreateStaff()` | Create new staff member | Invalidates staff list |
| `useUpdateStaff()` | Update staff member | Invalidates staff list + updates cache |
| `useActivateStaff()` | Activate a staff member | Invalidates staff list + updates cache |
| `useDeactivateStaff()` | Deactivate a staff member | Invalidates staff list + updates cache |
| `useDeleteStaff()` | Delete a staff member | Invalidates staff list |

## Types

```typescript
interface StaffMember {
  id: string
  email: string
  firstName: string
  lastName: string
  role: Exclude<UserRole, 'patient'>
  phone?: string
  avatar?: string
  clinicId?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}