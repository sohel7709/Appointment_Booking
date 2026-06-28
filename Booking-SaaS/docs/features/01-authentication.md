# Authentication & Authorization

## Overview
Handles user authentication, JWT token management, and authorization. Provides login, registration, token refresh, logout, and password change functionality.

## Base URL
- Local: `http://localhost:8080`
- All auth endpoints are prefixed with `/auth`

## Roles
| Role | Description |
|------|-------------|
| `SUPER_ADMIN` | Platform-wide access. Can manage all clinics, users, and settings. |
| `CLINIC_ADMIN` | Full access to clinic-scoped data (staff, patients, appointments, services). |
| `DOCTOR` | Access to own availability and clinic-scoped patient/appointment data. |
| `RECEPTIONIST` | Access to clinic-scoped patient/appointment management. |
| `PATIENT` | Public Booking — public access to book appointments. |

## Endpoints

### POST `/auth/login`
Login with email and password.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
    "refreshToken": "7da8f2c1-...",
    "tokenType": "Bearer",
    "expiresIn": 3600,
    "userId": "user-uuid",
    "email": "admin@example.com",
    "role": "CLINIC_ADMIN",
    "clinicId": "clinic-uuid",
    "fullName": "John Doe"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

**Error Response (401 Unauthorized):**
```json
{
  "success": false,
  "message": "Invalid email or password",
  "errors": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

### POST `/auth/register`
Register a new user. Requires SUPER_ADMIN or CLINIC_ADMIN role.

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "password": "password123",
  "phone": "+919876543210",
  "role": "CLINIC_ADMIN",
  "clinicId": "clinic-uuid"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "accessToken": "eyJhbG...",
    "refreshToken": "7da8f2c1-...",
    "tokenType": "Bearer",
    "expiresIn": 3600,
    "userId": "user-uuid",
    "email": "john.doe@example.com",
    "role": "CLINIC_ADMIN",
    "clinicId": "clinic-uuid",
    "fullName": "John Doe"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### POST `/auth/refresh`
Refresh the access token using a valid refresh token.

**Request Body:**
```json
{
  "refreshToken": "7da8f2c1-..."
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbG...",
    "refreshToken": "new-refresh-token-...",
    "tokenType": "Bearer",
    "expiresIn": 3600,
    "userId": "user-uuid",
    "email": "admin@example.com",
    "role": "CLINIC_ADMIN",
    "clinicId": "clinic-uuid",
    "fullName": "John Doe"
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### POST `/auth/logout`
Invalidate the current user's tokens. Requires authentication.

**Headers:** `Authorization: Bearer <accessToken>`

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Logged out successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

### POST `/auth/change-password`
Change the password for the authenticated user.

**Headers:** `Authorization: Bearer <accessToken>`

**Request Body:**
```json
{
  "currentPassword": "oldPassword123",
  "newPassword": "newPassword456",
  "confirmPassword": "newPassword456"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Password changed successfully",
  "data": null,
  "timestamp": "2024-06-12T10:00:00"
}
```

## Authentication Flow

### 1. Login
```
Frontend                   Backend
   |                          |
   |-- POST /auth/login ----->|
   |                          |-- Validate credentials
   |                          |-- Generate access token (JWT, 1hr expiry)
   |                          |-- Generate refresh token (UUID, 7 day expiry)
   |<-- 200 OK + tokens ------|
   |                          |
   |-- Store tokens           |
```

### 2. Authenticated Request
```
Frontend                   Backend
   |                          |
   |-- GET /clinics --------->|
   |   Authorization: Bearer  |
   |   <accessToken>          |
   |                          |-- Validate JWT signature
   |                          |-- Check expiration
   |                          |-- Load user & roles
   |                          |-- Check authorization
   |<-- 200 OK + data --------|
```

### 3. Token Refresh
```
Frontend                   Backend
   |                          |
   |-- POST /auth/refresh --->|
   |   { refreshToken }       |
   |                          |-- Validate refresh token
   |                          |-- Generate new access token
   |<-- 200 OK + new tokens --|
```

## Validation Constraints
| Field | Constraint |
|-------|-----------|
| `email` | Valid email format, required, unique |
| `password` | Must meet security requirements (min length, complexity) |
| `phone` | Required, unique |
| `role` | Must be a valid Role enum value |
| `clinicId` | Required for non-SUPER_ADMIN roles |

## How Response is Sent
The `AuthController` calls `AuthService` which performs the business logic. The service returns an `AuthResponse` DTO which is wrapped in `ApiResponse<AuthResponse>` using `ApiResponse.ok()` or `ApiResponse.created()` factory methods.

## Internal Implementation (AuthService)
- **Login:** Uses Spring Security's `AuthenticationManager` to validate credentials → generates JWT access token and UUID refresh token → tokens stored in-memory token store.
- **Register:** Validates role permissions → creates User entity with bcrypt-hashed password → generates tokens.
- **Refresh:** Validates refresh token exists in store → generates new access token (invalidates old refresh token, issues new one).
- **Logout:** Removes all tokens for the user from the token store.
- **Change Password:** Validates current password → hashes new password → saves to database.

## Dev Seeded Accounts
| Role | Email | Password | ClinicId |
|------|-------|----------|----------|
| SUPER_ADMIN | superadmin@booking.local | SuperAdmin123! | null |
| CLINIC_ADMIN | clinicadmin@clinic1.local | ClinicAdmin123! | clinic-1 |
| DOCTOR | doctor@clinic1.local | Doctor123! | clinic-1 |
| RECEPTIONIST | receptionist@clinic1.local | Reception123! | clinic-1 |