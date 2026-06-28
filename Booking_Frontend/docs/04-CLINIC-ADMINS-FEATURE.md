# Clinic Admins Feature

## Overview
The Clinic Admins feature allows Super Admin users to manage clinic administrators. It includes creating new clinic admins, viewing clinic users, and checking if a clinic already has an admin assigned.

## Pages
- `CreateClinicAdminPage` (`/super-admin/clinic-admins/new`) - Create a new clinic admin
- Clinic Admin is also referenced in `ClinicsListPage` and `ClinicDetailPage`

## API Endpoints

### 1. Create Clinic Admin
**POST** `/admin/users`

**Request Body:**
```json
{
  "firstName": "string",
  "lastName": "string",
  "email": "string",
  "password": "string",
  "clinicId": "string"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Admin user created",
  "data": {
    "id": "string",
    "email": "string",
    "firstName": "string",
    "lastName": "string",
    "role": "clinic_admin",
    "phone": "string | null",
    "avatar": "string | null",
    "clinicId": "string",
    "isActive": "boolean",
    "createdAt": "string (ISO 8601)",
    "updatedAt": "string (ISO 8601)"
  }
}
```

### 2. Get Clinic Users
**GET** `/admin/users?clinicId={clinicId}&limit=100`

**Query Parameters:**
- `clinicId` (string) - Filter by clinic ID
- `limit` (number) - Maximum results (default: 100)

**Response:**
```json
{
  "success": true,
  "message": "Users retrieved",
  "data": [
    {
      "id": "string",
      "email": "string",
      "firstName": "string",
      "lastName": "string",
      "role": "string",
      "phone": "string | null",
      "avatar": "string | null",
      "clinicId": "string",
      "isActive": "boolean",
      "createdAt": "string (ISO 8601)",
      "updatedAt": "string (ISO 8601)"
    }
  ]
}
```

### 3. Get Clinic Admin by Clinic ID (Best-Effort)
**GET** `/clinics/{clinicId}/users/admin`

**Response:** Single User object or 404/null if not found

## Frontend Hooks

### `useCreateClinicAdmin()`
- **Type:** Mutation
- **Purpose:** Create a new clinic admin user and assign them to a clinic
- **On Success:** Invalidates admin users query cache

### `useClinicAdmin(clinicId)`
- **Type:** Query
- **Purpose:** Check if a clinic already has an admin assigned
- **Enabled when:** `clinicId` is provided
- **Retry:** 1 time (best-effort, fails silently to null)
- **Note:** This is a best-effort query; if backend doesn't support it, returns null

### `useClinicUsers(clinicId)`
- **Type:** Query
- **Purpose:** Get all users associated with a specific clinic
- **Enabled when:** `clinicId` is provided
- **Retry:** 2 times
- **On error:** Returns empty array (fails silently)

## Data Normalization

Users from API are normalized to handle multiple field naming conventions:
- `id` or `_id` → `id`
- `firstName` or `first_name` → `firstName`
- `lastName` or `last_name` → `lastName`
- `phone` or `mobile` → `phone`
- `clinicId` or `clinic_id` → `clinicId`
- `isActive` or `active` → `isActive`
- `createdAt` or `created_at` → `createdAt`
- `updatedAt` or `updated_at` → `updatedAt`
- Role is lowercased to match `UserRole` type

## How Create Clinic Admin Flow Works

1. Super Admin fills form with firstName, lastName, email, password, clinicId
2. `useCreateClinicAdmin().mutate(data)` is called
3. POST request sent to `/admin/users`
4. On success: Admin users list cache is invalidated, which refreshes the clinic admin list
5. User is redirected back to clinic details or admin list