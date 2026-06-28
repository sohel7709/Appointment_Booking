# Doctor Availability

## Overview
Manages doctor schedules, holidays, leaves, and time slot generation. Enables clinics to configure when doctors are available and generate bookable time slots.

## Base URL
- All endpoints are prefixed with `/availability/clinics/{clinicId}/doctors/{doctorId}`
- Schedule/Holiday management requires SUPER_ADMIN or CLINIC_ADMIN
- Slot viewing available to all authenticated staff
- **Headers:** `Authorization: Bearer <accessToken>`

## Core Concepts

### Weekly Schedule
Defines a recurring weekly pattern of working hours and slot duration for a doctor.

### Holidays
Specific dates marked as non-working (e.g., public holidays). No slots generated on these dates.

### Leaves
Date ranges where the doctor is unavailable (e.g., vacation, sick leave). No slots generated within the range.

### Time Slots
Dynamically generated from the weekly schedule, excluding holidays and leaves. Each slot is either `AVAILABLE` or `BOOKED`.

## Endpoints

### POST `/availability/clinics/{clinicId}/doctors/{doctorId}/schedule`
Set or replace a doctor's weekly schedule.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |
| `doctorId` | Doctor's user ID |

**Request Body:**
```json
{
  "slotDuration": 30,
  "workingDays": [
    {
      "dayOfWeek": "MONDAY",
      "startTime": "09:00",
      "endTime": "17:00",
      "breakStart": "13:00",
      "breakEnd": "14:00"
    },
    {
      "dayOfWeek": "TUESDAY",
      "startTime": "09:00",
      "endTime": "17:00",
      "breakStart": "13:00",
      "breakEnd": "14:00"
    },
    {
      "dayOfWeek": "WEDNESDAY",
      "startTime": "09:00",
      "endTime": "17:00"
    },
    {
      "dayOfWeek": "THURSDAY",
      "startTime": "09:00",
      "endTime": "17:00"
    },
    {
      "dayOfWeek": "FRIDAY",
      "startTime": "09:00",
      "endTime": "13:00"
    }
  ]
}
```

**Field Descriptions:**
| Field | Description |
|-------|-------------|
| `slotDuration` | Length of each appointment slot in minutes (e.g., 15, 30, 60) |
| `workingDays[].dayOfWeek` | Day of week (MONDAY through SUNDAY) |
| `workingDays[].startTime` | Work start time (HH:mm) |
| `workingDays[].endTime` | Work end time (HH:mm) |
| `workingDays[].breakStart` | Optional break period start time |
| `workingDays[].breakEnd` | Optional break period end time |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Schedule updated",
  "data": {
    "doctorId": "doctor-uuid",
    "clinicId": "clinic-uuid",
    "slotDuration": 30,
    "workingDays": [
      {
        "dayOfWeek": "MONDAY",
        "startTime": "09:00",
        "endTime": "17:00",
        "breakStart": "13:00",
        "breakEnd": "14:00"
      }
    ],
    "holidays": [],
    "leaves": []
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/availability/clinics/{clinicId}/doctors/{doctorId}/schedule`
Get doctor's full availability configuration (schedule, holidays, leaves).

### POST `/availability/clinics/{clinicId}/doctors/{doctorId}/holidays`
Add holiday dates.

**Request Body:**
```json
{
  "dates": ["2024-12-25", "2024-12-26", "2025-01-01"]
}
```

### DELETE `/availability/clinics/{clinicId}/doctors/{doctorId}/holidays`
Remove holiday dates.

**Request Body:** Same as add holidays.

### POST `/availability/clinics/{clinicId}/doctors/{doctorId}/leaves`
Add a leave entry (date range where doctor is unavailable).

**Request Body:**
```json
{
  "startDate": "2024-07-15",
  "endDate": "2024-07-20",
  "reason": "Annual leave"
}
```

### DELETE `/availability/clinics/{clinicId}/doctors/{doctorId}/leaves/{leaveId}`
Remove a leave entry by its leave ID.

### GET `/availability/clinics/{clinicId}/doctors/{doctorId}/slots?date=YYYY-MM-DD`
Get available time slots for a specific date.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `date` | Date (YYYY-MM-DD) | Yes | Date to generate slots (today or future) |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Slots retrieved",
  "data": [
    {
      "startTime": "09:00",
      "endTime": "09:30",
      "status": "AVAILABLE"
    },
    {
      "startTime": "09:30",
      "endTime": "10:00",
      "status": "BOOKED"
    },
    {
      "startTime": "10:00",
      "endTime": "10:30",
      "status": "AVAILABLE"
    },
    {
      "startTime": "14:00",
      "endTime": "14:30",
      "status": "AVAILABLE"
    },
    {
      "startTime": "14:30",
      "endTime": "15:00",
      "status": "AVAILABLE"
    }
  ],
  "timestamp": "2024-06-12T10:00:00"
}
```

**Notes:**
- Returns empty list if doctor is off that day, on holiday, or on leave
- Only generates slots for today or future dates
- Slot duration is determined by the doctor's configured `slotDuration`

## Internal Implementation

### SlotService.getSlots(clinicId, doctorId, date)
1. Fetch doctor's availability config (schedule, holidays, leaves)
2. Check if date falls on a holiday → return empty list
3. Check if date falls within a leave period → return empty list
4. Check if date's day of week is in working days → return empty list if not
5. Generate time slots based on:
   - Working hours (startTime → endTime)
   - Slot duration
   - Break periods (excluded from slot generation)
6. Check each generated slot against existing appointments (marked as BOOKED if occupied)
7. Return list of TimeSlotResponse with status AVAILABLE or BOOKED

### DoctorAvailabilityService.setupSchedule()
1. Validate doctor belongs to clinic
2. Upsert availability configuration (create if not exists, replace if exists)
3. Save working days, slot duration
4. Return full DoctorAvailabilityResponse

### addHolidays/removeHolidays
1. Fetch existing availability config
2. Add/remove dates from holidays list
3. Save and return updated config

### addLeave/removeLeave
1. Fetch existing availability config
2. Add Leave entity or remove by ID
3. Save and return updated config

## Key Files
| File | Description |
|------|-------------|
| `DoctorAvailabilityController.java` | REST endpoints |
| `DoctorAvailabilityService.java` | Business logic for schedule/holidays/leaves |
| `SlotService.java` | Time slot generation engine |
| `ScheduleSetupRequest.java` | Request DTO for schedule setup |
| `DoctorAvailabilityResponse.java` | Response DTO with full config |
| `TimeSlotResponse.java` | Individual time slot response |
| `HolidayRequest.java` | Holiday dates request |
| `LeaveRequest.java` | Leave period request |
| `DoctorAvailability.java` | MongoDB entity |
| `WorkingDay.java` | Embedded working day definition |
| `Leave.java` | Embedded leave period |