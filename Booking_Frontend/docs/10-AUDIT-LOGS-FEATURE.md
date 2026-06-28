# Audit Logs Feature

## Overview
The Audit Logs feature provides a comprehensive audit trail of all actions performed in the system. It allows Super Admin users to monitor system activity, track changes, and investigate issues. Each log entry captures who performed what action, on which entity, when, and from where.

## Pages
- `AuditLogsPage` (`/super-admin/audit-logs`) - View and filter audit log entries

## API Endpoints

### 1. Get Audit Logs (Paginated)
**GET** `/admin/audit-logs`

**Query Parameters:**
- `page` (number) - Page number
- `limit` (number) - Page size
- `startDate` (string) - Filter by start date
- `endDate` (string) - Filter by end date
- `action` (string) - Filter by action type
- `performedBy` (string) - Filter by user who performed the action

**Response:**
```json
{
  "success": true,
  "message": "Audit logs retrieved",
  "data": {
    "data": [
      {
        "id": "string",
        "action": "string (e.g., CREATE, UPDATE, DELETE, LOGIN)",
        "entity": "string (e.g., CLINIC, USER, APPOINTMENT)",
        "entityId": "string | null",
        "performedBy": "string (user name)",
        "performedById": "string (user ID)",
        "details": {
          "key": "value"
        },
        "ipAddress": "string | null",
        "timestamp": "string (ISO 8601)",
        "createdAt": "string (ISO 8601)"
      }
    ],
    "pagination": {
      "page": "number",
      "limit": "number",
      "total": "number",
      "totalPages": "number",
      "hasNextPage": "boolean",
      "hasPrevPage": "boolean"
    }
  }
}
```

## Frontend Hooks

### `useAuditLogs(params)`
- **Type:** Query
- **Purpose:** Fetch paginated audit log entries with date range, action, and user filters
- **Query Key:** `['audit', 'logs', params]`
- **Retry:** 2 times on failure

## Types

```typescript
interface AuditLog {
  id: string
  action: string
  entity: string
  entityId?: string
  performedBy: string
  performedById: string
  details?: Record<string, unknown>
  ipAddress?: string
  timestamp: string
  createdAt: string
}

interface AuditLogFilters {
  startDate?: string
  endDate?: string
  action?: string
  performedBy?: string
  page?: number
  limit?: number
}