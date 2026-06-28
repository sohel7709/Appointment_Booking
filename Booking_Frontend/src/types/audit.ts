export type ActionCategory =
  | 'CLINIC'
  | 'USER'
  | 'SUBSCRIPTION'
  | 'SECURITY'
  | 'APPOINTMENT'
  | 'STAFF'
  | 'SYSTEM'

export interface AuditLog {
  id: string
  // Clinic context
  clinicId?: string
  clinicName?: string
  // Actor
  userId?: string
  userName?: string
  userRole?: string
  // Event
  actionType: string         // e.g. CLINIC_CREATED, LOGIN_FAILED
  entityType?: string        // e.g. CLINIC, USER, APPOINTMENT
  entityId?: string
  description?: string
  // Network
  ipAddress?: string
  userAgent?: string
  // Extra payload
  metadata?: Record<string, unknown>
  // Timestamp (backend: createdAt)
  createdAt: string
}

export interface AuditLogFilters {
  // Backend-accepted query params
  clinicId?: string
  actionType?: string
  entityType?: string
  userRole?: string
  dateFrom?: string
  dateTo?: string
  search?: string
  page?: number
  limit?: number
}

export interface AuditLogStats {
  todayLogs: number
  failedLogins: number
  clinicEvents: number
  userEvents: number
  systemEvents: number
}
