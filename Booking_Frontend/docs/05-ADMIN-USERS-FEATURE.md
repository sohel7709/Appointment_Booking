# Admin Users Feature

## Overview
The Admin Users feature allows Super Admin users to manage all system users including viewing, searching, filtering, activating/deactivating, and resetting passwords. This is a centralized user management hub.

## Pages
- `AdminUsersPage` (`/super-admin/users`) - List all admin users with search, role filter, status filter, and pagination

## API Endpoints

### 1. Get All Admin Users (Paginated)
**GET** `/admin/users`

**Query Parameters:**
- `page` (number, 0-based) - Page number
- `size` (number) - Page size
- `role` (string, UPPERCASE) - Filter by role (e.g., CLINIC_ADMIN, DOCTOR, RECEPTIONIST)
- `active` (boolean) - Filter by active status
- `search` (string) - Search term for user lookup

**Response:**
```json
{
  "success": true,
  "message": "Admin users retrieved",
  "data": {
    "data": [
      {
        "id": "string",
        "email": "string",
        "firstName": "string",
        "lastName": "string",
        "role": "string",
        "phone": "string | null",
        "avatar": "string | null",
        "clinicId": "string | null",
        "isActive": "boolean",
        "createdAt": "string (ISO 8601)",
        "updatedAt": "string (ISO 8601)"
      }
    ],
    "pagination": {
      "page": "number (1-based)",
      "limit": "number",
      "total": "number",
      "totalPages": "number",
      "hasNextPage": "boolean",
      "hasPrevPage": "boolean"
    }
  }
}
```

**Note:** The backend may return data in multiple formats:
- Standard `PaginatedResponse` with `data` + `pagination`
- Plain array of users
- Object with `users` array + direct `total`/`page`/`limit` fields

The frontend normalizes all these formats.

### 2. Get User By ID
**GET** `/admin/users/{id}`

**Response:** Single User object

### 3. Update User Status
**PATCH** `/admin/users/{userId}`

**Request Body:**
```json
{
  "active": "boolean"
}
```

**Response:** Updated User object

### 4. Reset User Password
**POST** `/admin/users/{userId}/reset-password`

**Request Body:**
```json
{
  "newPassword": "string"
}
```

**Response:** No content (204)

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useAdminUsers(params)` | Query | Get paginated list of admin users with search/filter |
| `useAdminUser(id)` | Query | Get single admin user by ID |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useUpdateUserStatus()` | Activate/deactivate a user | Invalidates admin users list |
| `useResetUserPassword()` | Reset a user's password | Invalidates admin users list |

## Data Normalization

The frontend normalizes user data from multiple possible API response shapes:

```typescript
const normalizeUser = (user: any): User => ({
  id: String(user.id ?? user._id ?? ''),
  email: String(user.email ?? ''),
  firstName: String(user.firstName ?? user.first_name ?? ''),
  lastName: String(user.lastName ?? user.last_name ?? ''),
  role: String(user.role ?? '').toLowerCase() as UserRole,
  phone: user.phone ?? user.mobile,
  avatar: user.avatar,
  clinicId: user.clinicId ?? user.clinic_id,
  isActive: user.isActive ?? user.active ?? true,
  createdAt: String(user.createdAt ?? user.created_at ?? new Date().toISOString()),
  updatedAt: String(user.updatedAt ?? user.updated_at ?? new Date().toISOString()),
})
```

## Types

```typescript
interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  phone?: string
  avatar?: string
  clinicId?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}