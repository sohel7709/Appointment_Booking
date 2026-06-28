# Booking SaaS — Feature Documentation

## Overview
This directory contains comprehensive documentation for each feature/module of the Booking SaaS platform. Each document covers:
- **Overview** — What the feature does
- **Endpoints** — Full API contract with request/response examples
- **How Response is Sent** — The service layer flow
- **Internal Implementation** — Step-by-step business logic
- **Validation Rules** — Field constraints
- **Key Files** — Source files involved

## Features Index

| # | Feature | Base Path | Auth Required | Primary Roles |
|---|---------|-----------|---------------|---------------|
| 01 | [Authentication](01-authentication.md) | `/auth` | Varies | All |
| 02 | [Platform Admin](02-platform-admin.md) | `/admin` | Yes | SUPER_ADMIN |
| 03 | [Clinic Management](03-clinic-management.md) | `/clinics` | Yes | SUPER_ADMIN, CLINIC_ADMIN |
| 04 | [Public Booking](04-public-booking.md) | `/public` | No | Public (unauthenticated) |
| 05 | [Appointment Engine](05-appointment-engine.md) | `/clinics/{clinicId}/appointments` | Yes | All staff |
| 06 | [Patient Management](06-patient-management.md) | `/patients/clinics/{clinicId}` | Yes | All staff |
| 07 | [Doctor Availability](07-doctor-availability.md) | `/availability/clinics/{clinicId}/doctors/{doctorId}` | Yes | ADMIN + STAFF (view) |
| 08 | [Service Management](08-service-management.md) | `/services/clinics/{clinicId}` | Yes | ADMIN (write), All (read) |
| 09 | [Invoice Management](09-invoice-management.md) | `/invoices` | Yes | SUPER_ADMIN, CLINIC_ADMIN, RECEPTIONIST |
| 10 | [Treatment Management](10-treatment-management.md) | `/treatments` | Yes | All staff |
| 11 | [User Management](11-user-management.md) | `/users` | Yes | SUPER_ADMIN, CLINIC_ADMIN |
| 12 | [Dashboard](12-dashboard.md) | `/dashboard` | Yes | All staff |
| 13 | [Clinic Settings](13-clinic-settings.md) | `/settings/clinics/{clinicId}` | Yes | SUPER_ADMIN, CLINIC_ADMIN |
| 14 | [Notifications](14-notifications.md) | `/notifications/clinics/{clinicId}` | Yes | CLINIC_ADMIN (list), Any (mark read) |

## Common API Response Envelope
Every endpoint returns responses in this standard format:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "errors": {
    "fieldName": "Error message"
  },
  "timestamp": "ISO-8601"
}
```

## Paginated Response Shape
```json
{
  "success": true,
  "message": "Records retrieved",
  "data": {
    "content": [ ... ],
    "page": 0,
    "size": 20,
    "totalElements": 150,
    "totalPages": 8
  }
}
```
Note: Some endpoints may use `PaginatedResponse` wrapper which includes `pagination` object with `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage` fields.

## Common Patterns

### Soft Delete
Most entities support soft deletion — records are marked with `deleted=true` flag rather than removed from the database. This ensures data retention for audit purposes.

### Multi-Tenancy
All clinic-scoped endpoints include `clinicId` in the URL path to enforce tenant isolation at the routing level.

### Status Lifecycles
- **Clinic:** PENDING_VERIFICATION → ACTIVE ↔ SUSPENDED → DELETED
- **Appointment:** PENDING → CONFIRMED → COMPLETED / CANCELLED / NO_SHOW
- **Invoice:** DRAFT → ISSUED → PAID / CANCELLED / VOID

### Authorization
- JWT Bearer token sent in `Authorization: Bearer <token>` header
- Role-based access control via `@PreAuthorize` annotations
- Five roles: SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, RECEPTIONIST, PATIENT