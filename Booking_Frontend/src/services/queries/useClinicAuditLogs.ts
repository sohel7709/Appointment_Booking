import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { AuditLog, AuditLogFilters, ApiResponse, PaginatedResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

export interface RecentActivity {
  id: string
  description: string
  actionType: string
  userName?: string
  userRole?: string
  createdAt: string
}

// GET /clinic-admin/audit-logs — tenant-isolated (backend forces clinicId from JWT)
const getClinicAuditLogs = async (params: AuditLogFilters = {}): Promise<PaginatedResponse<AuditLog>> => {
  const response = await apiClient.get<ApiResponse<PaginatedResponse<AuditLog>>>(
    API_ENDPOINTS.CLINIC_AUDIT_LOGS.BASE,
    { params }
  )
  return response.data.data
}

// GET /clinic-admin/audit-logs/{id}
const getClinicAuditLogById = async (id: string): Promise<AuditLog> => {
  const response = await apiClient.get<ApiResponse<AuditLog>>(
    API_ENDPOINTS.CLINIC_AUDIT_LOGS.BY_ID(id)
  )
  return response.data.data
}

// GET /clinic-admin/dashboard/recent-activities — last 10 activities for dashboard widget
const getRecentActivities = async (): Promise<RecentActivity[]> => {
  try {
    const response = await apiClient.get<ApiResponse<RecentActivity[]>>(
      API_ENDPOINTS.CLINIC_AUDIT_LOGS.RECENT_ACTIVITIES
    )
    return response.data.data ?? []
  } catch {
    return []
  }
}

export function useClinicAuditLogs(params: AuditLogFilters = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.AUDIT_LOGS, 'clinic', params],
    queryFn: () => getClinicAuditLogs(params),
    retry: 2,
    staleTime: 30_000,
  })
}

export function useClinicAuditLogById(id: string | null) {
  return useQuery({
    queryKey: [...QUERY_KEYS.AUDIT_LOGS, 'clinic', 'detail', id],
    queryFn: () => getClinicAuditLogById(id!),
    enabled: !!id,
    retry: 1,
  })
}

export function useRecentActivities() {
  return useQuery({
    queryKey: [...QUERY_KEYS.AUDIT_LOGS, 'clinic', 'recent'],
    queryFn: getRecentActivities,
    staleTime: 60_000,
    retry: 1,
  })
}
