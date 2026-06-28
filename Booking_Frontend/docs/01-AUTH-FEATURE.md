# Authentication Feature

## Overview
The Authentication feature handles user login, registration, logout, token refresh, password reset, and session management across the ClinicFlow application.

## Pages
- `LoginPage` (`/login`) - User login
- `RegisterPage` (`/register`) - New user registration
- `ForgotPasswordPage` (`/forgot-password`) - Forgot password flow

## API Endpoints

### 1. Login
**POST** `/auth/login`

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "string",
      "email": "string",
      "firstName": "string",
      "lastName": "string",
      "role": "patient | doctor | receptionist | clinic_admin | super_admin",
      "phone": "string | null",
      "avatar": "string | null",
      "clinicId": "string | null",
      "isActive": "boolean",
      "createdAt": "string (ISO 8601)",
      "updatedAt": "string (ISO 8601)"
    },
    "token": "string (JWT)",
    "refreshToken": "string (JWT)"
  }
}
```

### 2. Register
**POST** `/auth/register`

**Request Body:**
```json
{
  "email": "string",
  "password": "string",
  "firstName": "string",
  "lastName": "string",
  "role": "patient | doctor | receptionist | clinic_admin | super_admin",
  "phone": "string (optional)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": { "...User object..." },
    "token": "string (JWT)",
    "refreshToken": "string (JWT)"
  }
}
```

### 3. Logout
**POST** `/auth/logout`

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully",
  "data": null
}
```

### 4. Refresh Token
**POST** `/auth/refresh`

**Request Body:**
```json
{
  "refreshToken": "string"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Token refreshed",
  "data": {
    "token": "string (new JWT)"
  }
}
```

### 5. Get Current User
**GET** `/users/me`

**Response:**
```json
{
  "success": true,
  "message": "User retrieved",
  "data": { "...User object..." }
}
```

### 6. Forgot Password
**POST** `/auth/forgot-password`

**Request Body:**
```json
{
  "email": "string"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Password reset email sent",
  "data": null
}
```

### 7. Reset Password
**POST** `/auth/reset-password`

**Response:**
```json
{
  "success": true,
  "message": "Password reset successful",
  "data": null
}
```

## Frontend Hooks

### `useLogin()`
- **Type:** Mutation
- **Purpose:** Authenticate user with email/password
- **On Success:** Stores user, token, and refreshToken in Zustand authStore. Invalidates user query cache.
- **Usage:** `const { mutate, isLoading, error } = useLogin()`

### `useRegister()`
- **Type:** Mutation
- **Purpose:** Register a new user
- **On Success:** Same as login - stores credentials in authStore and invalidates user cache.

### `useLogout()`
- **Type:** Mutation
- **Purpose:** Logout current user
- **On Success:** Calls `logout()` on authStore (clears user/token/refreshToken), clears all query caches.

### `useCurrentUser()`
- **Type:** Query
- **Purpose:** Fetch current authenticated user profile
- **Enabled only when:** `isAuthenticated` is true
- **Cache:** 5 minutes stale time, retries once on failure.
- **Usage:** `const { data: user, isLoading } = useCurrentUser()`

## How Login Flow Works (Frontend)

1. User submits email + password on LoginPage
2. `useLogin().mutate(credentials)` is called
3. POST request sent to `/auth/login`
4. On success response:
   - `data.user` → stored in authStore via `setUser()`
   - `data.token` → stored in authStore via `setToken()` (used for Bearer auth in API client)
   - `data.refreshToken` → stored in authStore via `setRefreshToken()` (used for token refresh)
   - React Query cache invalidated for user query
5. On error: Error message displayed using `ApiClient.handleError()` which extracts message from response or shows fallback

## Token Refresh Flow (Automatic via Axios Interceptor)

1. Any API call returns 401 status
2. Interceptor checks if request already retried (`_retry` flag)
3. If not retried, sets `isRefreshing = true`
4. Sends POST to `/auth/refresh` with stored refreshToken
5. On success: Updates token in authStore, retries failed request
6. On failure: Clears auth state, rejects all queued requests
7. If another 401 occurs while refreshing, it queues the request to retry after refresh completes

## How the Auth Store Works

The `authStore` (Zustand) manages:
- `user: User | null` - Current logged in user object
- `token: string | null` - JWT access token
- `refreshToken: string | null` - JWT refresh token
- `isAuthenticated: boolean` - Computed from token existence
- `isLoading: boolean` - Loading state

**Actions:**
- `setUser(user)` - Set current user
- `setToken(token)` - Set access token
- `setRefreshToken(token)` - Set refresh token
- `logout()` - Clear all auth state
- `setLoading(loading)` - Set loading state

## Route Protection

- API client automatically attaches `Authorization: Bearer {token}` header to all requests except auth public endpoints (login, register, refresh, forgot-password)
- The app uses `PermissionRoute` component for role-based route protection
- `RouteGuards` component handles authentication state checks

## Types

```typescript
interface LoginCredentials {
  email: string
  password: string
}

interface RegisterData {
  email: string
  password: string
  firstName: string
  lastName: string
  role: UserRole
  phone?: string
}

interface AuthResponse {
  user: User
  token: string
  refreshToken: string
}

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

type UserRole = 'patient' | 'doctor' | 'receptionist' | 'clinic_admin' | 'super_admin'