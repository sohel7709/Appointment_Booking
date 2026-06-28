# Clinic Settings

## Overview
Key-value store for clinic-specific configuration settings. Allows clinics to customize their operational preferences.

## Base URL
- All endpoints are prefixed with `/settings/clinics/{clinicId}`
- Requires authentication with SUPER_ADMIN or CLINIC_ADMIN role
- **Headers:** `Authorization: Bearer <accessToken>`

## Endpoints

### GET `/settings/clinics/{clinicId}`
Get all settings for a clinic.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Settings retrieved",
  "data": {
    "businessHours": {
      "monday": { "open": "09:00", "close": "18:00" },
      "tuesday": { "open": "09:00", "close": "18:00" },
      "wednesday": { "open": "09:00", "close": "18:00" },
      "thursday": { "open": "09:00", "close": "18:00" },
      "friday": { "open": "09:00", "close": "13:00" }
    },
    "appointmentReminderEnabled": true,
    "defaultSlotDuration": 30,
    "allowPublicBooking": true,
    "currency": "INR",
    "timezone": "Asia/Kolkata",
    "notificationPreferences": {
      "email": true,
      "sms": true,
      "whatsapp": false
    }
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### PUT `/settings/clinics/{clinicId}`
Update clinic settings. Accepts a flexible JSON object — any key-value pairs can be stored/updated.

**Request Body:**
```json
{
  "businessHours": {
    "monday": { "open": "08:00", "close": "17:00" }
  },
  "allowPublicBooking": false,
  "timezone": "Asia/Kolkata"
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Settings updated",
  "data": {
    "...updated settings object..."
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

## How Responses Are Sent
The `SettingsController` delegates to `SettingsService` which stores and retrieves settings as a flexible `Map<String, Object>` from MongoDB. This allows clinics to store arbitrary configuration without requiring schema changes.

## Key Files
| File | Description |
|------|-------------|
| `SettingsController.java` | REST endpoints |
| `SettingsService.java` | Business logic |
| `SettingsRepository.java` | MongoDB data access |
| `ClinicSettings.java` | MongoDB entity |