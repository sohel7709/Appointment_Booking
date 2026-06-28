# Dashboard

## Overview
Provides clinic-specific and platform-wide dashboard metrics and analytics.

## Base URL
- `/dashboard` — Clinic-level dashboard
- `/admin/dashboard` — Platform-level dashboard (see Platform Admin feature)
- Requires authentication
- **Headers:** `Authorization: Bearer <accessToken>`

## Endpoints

### GET `/dashboard/clinic/{clinicId}/metrics`
Get clinic-specific dashboard metrics. Available to all authenticated staff.

**Path Parameters:**
| Param | Description |
|-------|-------------|
| `clinicId` | Clinic MongoDB ID |

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Dashboard metrics retrieved successfully",
  "data": {
    "totalPatients": 320,
    "totalAppointments": 1250,
    "appointmentsToday": 15,
    "pendingAppointments": 8,
    "confirmedAppointments": 5,
    "completedAppointments": 2,
    "cancelledAppointments": 3,
    "revenueToday": 5250.00,
    "revenueThisMonth": 125000.00,
    "activeDoctorsCount": 5,
    "activeStaffCount": 12,
    "patientGrowthPercentage": 12.5,
    "appointmentGrowthPercentage": 8.3,
    "popularServices": [
      { "name": "General Consultation", "count": 85 },
      { "name": "Root Canal", "count": 42 },
      { "name": "Teeth Cleaning", "count": 38 }
    ],
    "appointmentsByStatus": [
      { "status": "PENDING", "count": 8 },
      { "status": "CONFIRMED", "count": 5 },
      { "status": "COMPLETED", "count": 2 },
      { "status": "CANCELLED", "count": 3 }
    ],
    "appointmentsByDate": [
      { "date": "2024-06-10", "count": 12 },
      { "date": "2024-06-11", "count": 18 },
      { "date": "2024-06-12", "count": 15 }
    ]
  },
  "timestamp": "2024-06-12T10:00:00"
}
```

### GET `/admin/dashboard`
Get platform-wide dashboard metrics. Requires SUPER_ADMIN role.

(Detailed in Platform Admin feature documentation — feature 02)

## Internal Implementation (DashboardService)

### getClinicMetrics(clinicId)
1. Validate clinic exists
2. Query AppointmentRepository for:
   - Total appointments count
   - Today's appointments
   - Appointments grouped by status
3. Query PatientRepository for total patient count
4. Query UserRepository for active staff/doctor counts
5. Query InvoiceRepository for revenue calculations
6. Aggregate data into DashboardMetricsResponse DTO
7. Return wrapped in ApiResponse

## Key Files
| File | Description |
|------|-------------|
| `DashboardController.java` | REST endpoints |
| `DashboardService.java` | Business logic for clinic metrics |
| `DashboardMetricsResponse.java` | Response DTO with all metrics |
| `AdminDashboardService.java` | Platform-level dashboard aggregation |
| `AdminDashboardResponse.java` | Platform dashboard response DTO |

## How Response Is Sent
The `DashboardController` calls `DashboardService.getClinicMetrics(clinicId)` which queries multiple repositories, aggregates the data, and returns a `DashboardMetricsResponse` DTO wrapped in `ApiResponse.ok()`.