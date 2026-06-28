import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { AuditLog, AuditLogFilters, ApiResponse, PaginatedResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

const getAuditLogs = async (params: AuditLogFilters = {}): Promise<PaginatedResponse<AuditLog>> => {
  const response = await apiClient.get<ApiResponse<PaginatedResponse<AuditLog>>>(
    API_ENDPOINTS.ADMIN.AUDIT_LOGS,
    { params }
  )
  return response.data.data
}

const getAuditLogById = async (id: string): Promise<AuditLog> => {
  const response = await apiClient.get<ApiResponse<AuditLog>>(
    `${API_ENDPOINTS.ADMIN.AUDIT_LOGS}/${id}`
  )
  return response.data.data
}

export function useAuditLogs(params: AuditLogFilters = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.AUDIT_LOGS, params],
    queryFn: () => getAuditLogs(params),
    retry: 2,
    staleTime: 30_000,
  })
}

export function useAuditLogById(id: string | null) {
  return useQuery({
    queryKey: [...QUERY_KEYS.AUDIT_LOGS, 'detail', id],
    queryFn: () => getAuditLogById(id!),
    enabled: !!id,
    retry: 1,
  })
}
