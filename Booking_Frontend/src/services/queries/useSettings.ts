import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { ApiResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

/**
 * Current frontend codebase doesn't yet define dedicated TS types for these payloads,
 * so we keep the hooks strongly typed at the response-envelope level only.
 */
type ClinicSettings = any
type NotificationItem = any
type UserProfile = any
type ChangePasswordData = {
  currentPassword: string
  newPassword: string
}

export function useClinicSettings(clinicId?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SETTINGS, clinicId || 'no-clinic'],
    queryFn: async () => {
      if (!clinicId) return null
      try {
        const response = await apiClient.get<ApiResponse<ClinicSettings>>(
          `/settings/clinics/${clinicId}`
        )
        return response.data.data
      } catch (error: any) {
        if (error?.response?.status === 403 || error?.response?.status === 404) return null
        throw error
      }
    },
    retry: false,
    enabled: (options?.enabled ?? true) && !!clinicId,
  })
}



export function useUpdateClinicSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ clinicId, data }: { clinicId?: string; data: ClinicSettings }) => {
      if (!clinicId) throw new Error('clinicId required to update settings')
      const response = await apiClient.put<ApiResponse<ClinicSettings>>(
        `/settings/clinics/${clinicId}`,
        data
      )
      return response.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SETTINGS })
    },
  })
}

export function useClinicNotifications(clinicId?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.NOTIFICATIONS, clinicId || 'current-clinic'],
    queryFn: async () => {
      try {
        const response = await apiClient.get<ApiResponse<NotificationItem[]>>(
          API_ENDPOINTS.NOTIFICATIONS.BASE
        )
        return response.data.data ?? []
      } catch (error: any) {
        // Silently handle 403 — user doesn't have permission to view notifications
        if (error?.response?.status === 403) return []
        throw error
      }
    },
    retry: false,
    enabled: options?.enabled ?? true,
  })
}


export function useMarkNotificationRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id }: { clinicId?: string; id: string }) => {
      const response = await apiClient.patch<ApiResponse<NotificationItem>>(
        API_ENDPOINTS.NOTIFICATIONS.READ(id),
        {}
      )
      return response.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<ApiResponse<void>>(
        '/notifications/mark-all-read',
        {}
      )
      return response.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS })
    },
  })
}


export function useClinicAdminProfile() {
  return useQuery({
    queryKey: [...QUERY_KEYS.USER, 'profile'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<UserProfile>>(API_ENDPOINTS.PROFILE.BASE)
      return response.data.data
    },
    retry: 2,
  })
}

export function useUpdateClinicAdminProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UserProfile) => {
      const response = await apiClient.patch<ApiResponse<UserProfile>>(API_ENDPOINTS.PROFILE.BASE, data)
      return response.data.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.USER })
      queryClient.setQueryData([...QUERY_KEYS.USER, 'profile'], data)
    },
  })
}

export function useChangeClinicAdminPassword() {
  return useMutation({
    mutationFn: async (data: ChangePasswordData) => {
      const response = await apiClient.patch<ApiResponse<void>>(
        API_ENDPOINTS.PROFILE.CHANGE_PASSWORD,
        data
      )
      return response.data.data
    },
  })
}
