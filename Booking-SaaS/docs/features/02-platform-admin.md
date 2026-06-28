# Platform Admin (SUPER_ADMIN)

## Overview
Platform-level administration features available only to SUPER_ADMIN users. Includes clinic onboarding, user management, audit logs, system health monitoring, and dashboard metrics.

## Base URL
- All endpoints are prefixed with `/admin`
- Requires authentication with SUPER_ADMIN role
- **Headers:** `Authorization: Bearer <accessToken>`

## Endpoints

### Dashboard

#### GET `/admin/dashboard`
Get platform-wide dashboard metrics.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Dashboard metrics retrieved",
  "data": {
    "totalClinics": 25,
    "activeClinics": 18,
    "totalUsers": 120,
    "totalAppointments": 4500,
    "totalPatients": 3200,
    "totalRevenue": 575000.00,
    "recentRegistrations": 5,
    "appointmentsToday": 45,
    "clinicDistribution": [
      { "status": "ACTIVE", "count": 18 },
      { "status": "PENDING_VERIFICATION", "count": 4 },
      { "status": "SUSPENDED", "count": 3 }
    ]
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### Clinic Onboarding

#### POST `/admin/clinics/onboard`
Atomically create a new clinic and its first CLINIC_ADMIN user.

**Request Body:**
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
  "description": "Premium dental care clinic",
  "subscriptionPlan": "STARTER",
  "firstName": "Admin",
  "lastName": "User",
  "adminEmail": "admin@sunrise.com",
  "adminPassword": "password123"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Clinic onboarded successfully",
  "data": {
    "clinicId": "clinic-uuid",
    "clinicName": "Sunrise Dental",
    "slug": "sunrise-dental",
    "adminId": "user-uuid",
    "adminEmail": "admin@sunrise.com",
    "status": "PENDING_VERIFICATION"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### User Management

#### POST `/admin/users`
Create a new clinic admin user.

**Request Body:**
```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "password": "SecurePass123!",
  "phone": "+919876543210",
  "clinicId": "clinic-uuid"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "Clinic admin created",
  "data": {
    "id": "user-uuid",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane@example.com",
    "role": "CLINIC_ADMIN",
    "clinicId": "clinic-uuid",
    "active": true
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

#### GET `/admin/users`
List all users with optional filters.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `clinicId` | String | Filter by clinic |
| `role` | String | Filter by role (e.g., CLINIC_ADMIN, DOCTOR) |
| `search` | String | Search by name or email |
| `page` | Integer | Page number (0-based) |
| `size` | Integer | Page size (default: 20) |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Users retrieved",
  "data": {
    "data": [
      {
        "id": "u1",
        "firstName": "Jane",
        "lastName": "Doe",
        "email": "jane@example.com",
        "clinicId": "c1",
        "role": "CLINIC_ADMIN",
        "active": true
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 42,
      "totalPages": 3,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

#### PATCH `/admin/users/{id}/disable`
Disable a user account.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User disabled",
  "data": {
    "id": "user-uuid",
    "active": false
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

#### PATCH `/admin/users/{id}/activate`
Activate a disabled user account.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "User activated",
  "data": {
    "id": "user-uuid",
    "active": true
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

#### POST `/admin/users/{id}/reset-password`
Reset a user's password.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `newPassword` | String | The new password to set |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Password reset successful",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

### Audit Logs

#### GET `/admin/audit-logs`
Get platform audit logs with optional filters.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `action` | String | Filter by action type (e.g., CREATE, UPDATE, DELETE) |
| `performedBy` | String | Filter by user who performed the action |
| `start` | DateTime | Start of date range (ISO-8601) |
| `end` | DateTime | End of date range (ISO-8601) |
| `page` | Integer | Page number |
| `size` | Integer | Page size (default: 20, sorted by timestamp DESC) |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Audit logs retrieved",
  "data": {
    "content": [
      {
        "id": "log-uuid",
        "action": "USER_CREATED",
        "entityType": "User",
        "entityId": "user-uuid",
        "performedBy": "superadmin@booking.local",
        "details": "Created user jane@example.com with role CLINIC_ADMIN",
        "timestamp": "2024-06-12T09:30:00"
      }
    ],
    "page": 1,
    "size": 20,
    "totalElements": 150,
    "totalPages": 8
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### System Health

#### GET `/admin/system-health`
Get platform system health status.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "System health retrieved",
  "data": {
    "database": "CONNECTED",
    "mongodb": "CONNECTED",
    "diskSpace": "AVAILABLE (85% free)",
    "memory": "HEALTHY (60% used)",
    "uptime": "5 days 3 hours 12 minutes",
    "activeSessions": 48,
    "lastBackup": "2024-06-11T22:00:00"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### Legacy Metrics Endpoint

#### GET `/admin/metrics`
Legacy endpoint — same as GET `/admin/dashboard`.

## How Responses Are Sent
The `AdminController` delegates to service classes:
- `AdminDashboardService` — aggregates dashboard metrics
- `AdminUserService` — CRUD operations for users
- `AdminOnboardingService` — atomic clinic+admin creation (transactional)
- `AuditLogService` — query audit logs with pagination
- `AdminSystemHealthService` — check system components

Each service returns DTOs wrapped in `ApiResponse` using factory methods.

## Internal Implementation Details

### AdminOnboardingService.onboardClinic()
1. Validates slug uniqueness
2. Creates Clinic entity with PENDING_VERIFICATION status
3. Creates User entity with CLINIC_ADMIN role (bcrypt hashed password)
4. Links user to clinic
5. Logs audit entry for clinic creation
6. Returns Map with clinicId, adminId, status

### AdminUserService.createClinicAdmin()
1. Validates clinic exists
2. Validates email uniqueness
3. Creates User entity with CLINIC_ADMIN role
4. Logs audit entry

### AdminDashboardService
- Aggregates counts from Clinic, User, Appointment, Patient, Invoice repositories
- Calculates revenue from invoices with PAID/ISSUED status
- Returns AdminDashboardResponse DTO

### AuditLogService
- Queries AuditLogRepository with optional filters (action, performedBy, date range)
- Returns Spring Data Page<AuditLog> wrapped in ApiResponse

## Validation Constraints
| Field | Constraint |
|-------|-----------|
| `clinicName` | 2-100 chars, Required |
| `slug` | 3-80 chars, Required, Regex: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `clinicEmail` | Valid email, Required, Unique |
| `clinicPhone` | Required, Unique |
| `adminEmail` | Valid email, Required |
| `adminPassword` | Required, min 8 chars |
| `subscriptionPlan` | Optional (FREE, STARTER, PROFESSIONAL, ENTERPRISE) |