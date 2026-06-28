# Availability Feature (Doctor)

## Overview
The Availability feature allows doctors to manage their working schedule, set holidays, request leaves, and configure slot durations. This ensures accurate time slot availability for patient bookings and appointments.

## Pages
- `AvailabilityPage` (`/doctor/availability`) - Doctor's availability management dashboard

## API Endpoints

### 1. Get Availability Settings
**GET** `/availability`

**Response:**
```json
{
  "success": true,
  "message": "Availability settings retrieved",
  "data": {
    "doctorId": "string",
    "slotDuration": "number (minutes: 15, 30, 45, 60)",
    "weeklySchedule": [
      {
        "id": "string",
        "doctorId": "string",
        "dayOfWeek": "number (0=Sunday, 1=Monday, etc.)",
        "slots": [
          {
            "id": "string",
            "startTime": "string (HH:mm)",
            "endTime": "string (HH:mm)"
          }
        ],
        "isAvailable": "boolean"
      }
    ],
    "holidays": [
      {
        "id": "string",
        "doctorId": "string",
        "date": "string (YYYY-MM-DD)",
        "reason": "string | null",
        "isFullDay": "boolean",
        "startTime": "string | null",
        "endTime": "string | null"
      }
    ],
    "leaves": [
      {
        "id": "string",
        "doctorId": "string",
        "startDate": "string",
        "endDate": "string",
        "reason": "string",
        "status": "pending | approved | rejected",
        "createdAt": "string (ISO 8601)"
      }
    ]
  }
}
```

### 2. Get Weekly Schedule
**GET** `/availability/schedule`

**Response:**
```json
{
  "success": true,
  "message": "Schedule retrieved",
  "data": [
    {
      "id": "string",
      "doctorId": "string",
      "dayOfWeek": "number",
      "slots": [
        {
          "id": "string",
          "startTime": "string",
          "endTime": "string"
        }
      ],
      "isAvailable": "boolean"
    }
  ]
}
```

### 3. Update Weekly Schedule
**PUT** `/availability/schedule`

**Request Body:**
```json
{
  "dayOfWeek": "number",
  "isAvailable": "boolean",
  "slots": [
    {
      "startTime": "string (HH:mm)",
      "endTime": "string (HH:mm)"
    }
  ]
}
```

**Response:** Updated WeeklySchedule object

### 4. Get Holidays
**GET** `/availability/holidays`

**Response:** Array of Holiday objects

### 5. Add Holiday
**POST** `/availability/holidays`

**Request Body:**
```json
{
  "date": "string (YYYY-MM-DD)",
  "reason": "string (optional)",
  "isFullDay": "boolean",
  "startTime": "string (optional, HH:mm)",
  "endTime": "string (optional, HH:mm)"
}
```

**Response:** Created Holiday object

### 6. Delete Holiday
**DELETE** `/availability/holidays/{holidayId}`

**Response:** No content (204)

### 7. Get Leaves
**GET** `/availability/leaves`

**Response:** Array of Leave objects

### 8. Request Leave
**POST** `/availability/leaves`

**Request Body:**
```json
{
  "startDate": "string",
  "endDate": "string",
  "reason": "string"
}
```

**Response:** Created Leave object (status: pending)

### 9. Delete Leave
**DELETE** `/availability/leaves/{leaveId}`

**Response:** No content (204)

### 10. Update Slot Duration
**PATCH** `/availability`

**Request Body:**
```json
{
  "slotDuration": "number (minutes)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Slot duration updated",
  "data": {
    "slotDuration": "number"
  }
}
```

## Frontend Hooks

### Queries
| Hook | Type | Purpose |
|------|------|---------|
| `useAvailability()` | Query | Get full availability settings (schedule, holidays, leaves) |
| `useSchedule()` | Query | Get weekly schedule only |
| `useHolidays()` | Query | Get holidays list |
| `useLeaves()` | Query | Get leaves list |

### Mutations
| Hook | Purpose | On Success |
|------|---------|------------|
| `useUpdateSchedule()` | Update weekly schedule for a specific day | Invalidates availability + schedule cache |
| `useAddHoliday()` | Add a holiday/blocked date | Invalidates availability + holidays cache |
| `useDeleteHoliday()` | Remove a holiday | Invalidates availability + holidays cache |
| `useRequestLeave()` | Submit a leave request | Invalidates availability + leaves cache |
| `useDeleteLeave()` | Cancel a leave request | Invalidates availability + leaves cache |
| `useUpdateSlotDuration()` | Change appointment slot duration | Invalidates availability cache |

## Types

```typescript
interface TimeSlot {
  id: string
  startTime: string
  endTime: string
}

interface WeeklySchedule {
  id: string
  doctorId: string
  dayOfWeek: number // 0 = Sunday, 1 = Monday, etc.
  slots: TimeSlot[]
  isAvailable: boolean
}

interface Holiday {
  id: string
  doctorId: string
  date: string
  reason?: string
  isFullDay: boolean
  startTime?: string
  endTime?: string
}

interface Leave {
  id: string
  doctorId: string
  startDate: string
  endDate: string
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

interface AvailabilitySettings {
  doctorId: string
  slotDuration: number // in minutes (15, 30, 45, 60)
  weeklySchedule: WeeklySchedule[]
  holidays: Holiday[]
  leaves: Leave[]
}

interface CreateHolidayData {
  date: string
  reason?: string
  isFullDay: boolean
  startTime?: string
  endTime?: string
}

interface CreateLeaveData {
  startDate: string
  endDate: string
  reason: string
}

interface UpdateScheduleData {
  dayOfWeek: number
  isAvailable: boolean
  slots: TimeSlot[]
}