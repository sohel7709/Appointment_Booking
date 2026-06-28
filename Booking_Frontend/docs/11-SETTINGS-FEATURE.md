# Settings Feature

## Overview
The Settings feature manages system-wide and clinic-specific configurations. It includes clinic settings, notifications, user profile management, and password changes. This feature is used by both Super Admin (system-wide settings) and Clinic Admin (clinic-specific settings).

## Pages
- `SystemSettingsPage` (`/super-admin/settings`) - System-wide settings (Super Admin)
- `ClinicSettingsPage` (`/clinic-admin/settings`) - Clinic-specific settings (Clinic Admin)
- `ProfilePage` (`/super-admin/profile`) - User profile management

## API Endpoints

### 1. Get Clinic Settings
**GET** `/settings`

**Response:**
```json
{
  "success": true,
  "message": "Settings retrieved",
  "data": {
    "clinic": { "...clinic settings object..." },
    "workingHours": { "...working hours..." },
    "notifications": { "...notification preferences..." },
    "general": { "...general settings..." }
  }
}
```

### 2. Update Clinic Settings
**PATCH** `/settings`

**Request Body:**
```json
{
  "...": "any settings fields to update"
}
```

**Response:** Updated settings object

### 3. Get Notifications
**GET** `/notifications`

**Response:**
```json
{
  "success": true,
  "message": "Notifications retrieved",
  "data": [
    {
      "id": "string",
      "title": "string",
      "message": "string",
      "type": "string",
      "isRead": "boolean",
      "createdAt": "string (ISO 8601)"
    }
  ]
}
```

### 4. Mark Notification as Read
**PATCH** `/notifications/{id}/read`

**Response:** Updated notification object

### 5. Get User Profile
**GET** `/profile`

**Response:**
```json
{
  "success": true,
  "message": "Profile retrieved",
  "data": {
    "id": "string",
    "email": "string",
    "firstName": "string",
    "lastName": "string",
    "phone": "string | null",
    "avatar": "string | null"
  }
}
```

### 6. Update User Profile
**PATCH** `/profile`

**Request Body:**
```json
{
  "firstName": "string (optional)",
  "lastName": "string (optional)",
  "phone": "string (optional)",
  "avatar": "string (optional)"
}
```

**Response:** Updated profile object

### 7. Change Password
**PATCH** `/profile/change-password`

**Request Body:**
```json
{
  "currentPassword": "string",
  "newPassword": "string"
}
```

**Response:** No content (204)

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useClinicSettings(clinicId?)` | Query | Get clinic settings (with optional clinic ID) |
| `useClinicNotifications(clinicId?)` | Query | Get notifications for a clinic |
| `useClinicAdminProfile()` | Query | Get current user's profile |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useUpdateClinicSettings()` | Update clinic settings | Invalidates settings cache |
| `useMarkNotificationRead()` | Mark a notification as read | Invalidates notifications cache |
| `useUpdateClinicAdminProfile()` | Update user profile | Invalidates user cache + updates profile cache |
| `useChangeClinicAdminPassword()` | Change user password | No cache invalidation |

## How Profile Update Flow Works

1. User edits their profile (firstName, lastName, phone, etc.)
2. `useUpdateClinicAdminProfile().mutate(data)` is called
3. PATCH request sent to `/profile`
4. On success: User query cache is invalidated, profile-specific cache is updated with new data

## How Password Change Flow Works

1. User provides current password + new password
2. `useChangeClinicAdminPassword().mutate(data)` is called
3. PATCH request sent to `/profile/change-password`
4. On success: User is notified (password changed successfully)
5. Note: This does NOT automatically log out or invalidate caches