# Dashboard Feature

## Overview
The Dashboard feature provides role-specific landing pages with key metrics, recent activities, upcoming appointments, and chart data. Different dashboard views exist for Super Admin, Clinic Admin, Doctor, Receptionist, and Patient roles.

## Pages
- `SuperAdminDashboard` (`/super-admin/dashboard`) - Super admin metrics
- `ClinicAdminDashboard` (`/clinic-admin/dashboard`) - Clinic admin metrics
- `DoctorDashboard` (`/doctor/dashboard`) - Doctor-specific dashboard
- `ReceptionistDashboard` (`/receptionist/dashboard`) - Receptionist dashboard
- `PatientDashboard` (`/patient/dashboard`) - Patient dashboard (via DashboardPage)

## API Endpoints

### 1. Get Dashboard Stats (General)
**GET** `/dashboard/stats`

**Response:**
```json
{
  "success": true,
  "message": "Dashboard stats retrieved",
  "data": {
    "todayAppointments": "number",
    "pendingAppointments": "number",
    "completedAppointments": "number",
    "cancelledAppointments": "number",
    "totalPatients": "number",
    "totalDoctors": "number"
  }
}
```

### 2. Get Clinic Dashboard Metrics
**GET** `/dashboard`

**Response:**
```json
{
  "success": true,
  "message": "Dashboard metrics retrieved",
  "data": {
    "clinicId": "string (optional)",
    "date": "string (optional)",
    "todayAppointments": "number",
    "pendingAppointments": "number",
    "completedAppointments": "number",
    "cancelledAppointments": "number",
    "totalPatients": "number",
    "totalDoctors": "number",
    "todaysRevenue": "number",
    "upcomingAppointments": "number"
  }
}
```

### 3. Get Recent Activity
**GET** `/dashboard/activity`

**Response:**
```json
{
  "success": true,
  "message": "Recent activity retrieved",
  "data": [
    {
      "id": "string",
      "type": "appointment_created | appointment_completed | appointment_cancelled | patient_registered | booking_created",
      "description": "string",
      "timestamp": "string (ISO 8601)"
    }
  ]
}
```

### 4. Get Upcoming Appointments
**GET** `/dashboard/upcoming-appointments`

**Response:**
```json
{
  "success": true,
  "message": "Upcoming appointments retrieved",
  "data": [
    {
      "id": "string",
      "patientName": "string",
      "doctorName": "string",
      "date": "string",
      "startTime": "string",
      "endTime": "string",
      "type": "string"
    }
  ]
}
```

### 5. Get Today's Appointments
**GET** `/dashboard/today-appointments`

**Response:**
```json
{
  "success": true,
  "message": "Today's appointments retrieved",
  "data": {
    "data": [
      {
        "id": "string",
        "patientId": "string",
        "doctorId": "string",
        "date": "string",
        "startTime": "string",
        "endTime": "string",
        "status": "string"
      }
    ],
    "count": "number"
  }
}
```

### 6. Get Chart Data
**GET** `/dashboard/chart/{type}` where type = `weekly` or `monthly`

**Response:**
```json
{
  "success": true,
  "message": "Chart data retrieved",
  "data": {
    "labels": ["string array - dates/labels"],
    "values": ["number array - values"]
  }
}
```

## Frontend Hooks

### `useDashboardStats()`
- **Type:** Query
- **Purpose:** Fetch general dashboard statistics
- **Query Key:** `['dashboard', 'stats']`

### `useClinicDashboardMetrics()`
- **Type:** Query
- **Purpose:** Fetch clinic-level dashboard metrics including revenue data
- **Query Key:** `['dashboard', 'clinic-admin']`
- **Retry:** 2 times on failure
- **Data Normalization:** Handles multiple possible field name conventions (e.g., `todayAppointments` / `todaysAppointments` / `pending`)

### `useRecentActivity()`
- **Type:** Query
- **Purpose:** Fetch recent activity feed
- **Query Key:** `['dashboard', 'activity']`
- **Stale Time:** 30 seconds (frequently refreshed)

### `useUpcomingAppointments()`
- **Type:** Query
- **Purpose:** Fetch upcoming appointments list
- **Query Key:** `['dashboard', 'upcoming']`

### `useTodaysAppointments()`
- **Type:** Query
- **Purpose:** Fetch today's appointments list
- **Query Key:** `['dashboard', 'today']`

### `useChartData(type)`
- **Type:** Query
- **Purpose:** Fetch weekly or monthly chart data
- **Query Key:** `['dashboard', 'chart', type]`
- **Parameter:** `type` can be `'weekly'` or `'monthly'`

## Data Normalization

The frontend normalizes dashboard metrics to handle varying backend response shapes:

```typescript
const normalizeDashboardMetrics = (metrics: any): ClinicDashboardMetrics => ({
  clinicId: metrics.clinicId,
  date: metrics.date,
  todayAppointments: Number(metrics.todayAppointments ?? metrics.todaysAppointments ?? 0),
  pendingAppointments: Number(metrics.pendingAppointments ?? metrics.pending ?? 0),
  completedAppointments: Number(metrics.completedAppointments ?? metrics.completed ?? 0),
  cancelledAppointments: Number(metrics.cancelledAppointments ?? metrics.cancelled ?? 0),
  totalPatients: Number(metrics.totalPatients ?? 0),
  totalDoctors: Number(metrics.totalDoctors ?? 0),
  todaysRevenue: Number(metrics.todaysRevenue ?? 0),
  upcomingAppointments: Number(metrics.upcomingAppointments ?? 0),
})
```

## Types

```typescript
interface DashboardStats {
  todayAppointments: number
  pendingAppointments: number
  completedAppointments: number
  cancelledAppointments: number
  totalPatients: number
  totalDoctors: number
}

interface ClinicDashboardMetrics extends DashboardStats {
  clinicId?: string
  date?: string
  todaysRevenue?: number
  upcomingAppointments?: number
}

interface RecentActivity {
  id: string
  type: 'appointment_created' | 'appointment_completed' | 'appointment_cancelled' | 'patient_registered' | 'booking_created'
  description: string
  timestamp: string
}

interface UpcomingAppointment {
  id: string
  patientName: string
  doctorName: string
  date: string
  startTime: string
  endTime: string
  type: string
}

interface ChartData {
  labels: string[]
  values: number[]
}