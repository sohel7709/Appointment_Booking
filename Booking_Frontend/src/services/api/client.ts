import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios'
import { useAuthStore } from '@/store'

const API_BASE_URL_RAW = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Backend auth routes are served from /auth/* (not /api/auth/*).
// If VITE_API_URL includes a trailing "/api", strip it so
// API_ENDPOINTS.AUTH.LOGIN resolves to `${baseURL}/auth/login`.
const API_BASE_URL = API_BASE_URL_RAW.endsWith('/api')
  ? API_BASE_URL_RAW.slice(0, -'/api'.length)
  : API_BASE_URL_RAW


export class ApiClient {
  private static instance: AxiosInstance
  private static isRefreshing = false
  private static failedQueue: Array<{
    resolve: (value: unknown) => void
    reject: (reason?: unknown) => void
  }> = []

  static getInstance(): AxiosInstance {
    if (!ApiClient.instance) {
      ApiClient.instance = ApiClient.createInstance()
    }
    return ApiClient.instance
  }

  private static createInstance(): AxiosInstance {
    const instance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor
    instance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const url = String(config.url ?? '')
        const isPublicEndpoint =
          url === API_ENDPOINTS.AUTH.LOGIN ||
          url === API_ENDPOINTS.AUTH.REGISTER ||
          url === API_ENDPOINTS.AUTH.REFRESH ||
          url === API_ENDPOINTS.AUTH.FORGOT_PASSWORD ||
          url.startsWith('/booking/') ||
          url.startsWith('/public/')

        if (isPublicEndpoint) {
          return config
        }

        const token = useAuthStore.getState().token
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor
    instance.interceptors.response.use(
      (response: AxiosResponse) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

        const requestUrl = String(originalRequest.url ?? '')
        const isAuthEndpoint =
          requestUrl === API_ENDPOINTS.AUTH.LOGIN ||
          requestUrl === API_ENDPOINTS.AUTH.REGISTER ||
          requestUrl === API_ENDPOINTS.AUTH.REFRESH

        if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
          if (ApiClient.isRefreshing) {
            return new Promise((resolve, reject) => {
              ApiClient.failedQueue.push({ resolve, reject })
            }).then(() => instance(originalRequest))
          }

          originalRequest._retry = true
          ApiClient.isRefreshing = true

          try {
            const refreshToken = useAuthStore.getState().refreshToken
            if (refreshToken) {
              // Call refresh token endpoint
              const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken,
              })

              const { token: newToken } = response.data
              useAuthStore.getState().setToken(newToken)

              ApiClient.failedQueue.forEach(({ resolve }) => resolve(null))
              ApiClient.failedQueue = []

              return instance(originalRequest)
            }
          } catch (refreshError) {
            ApiClient.failedQueue.forEach(({ reject }) => reject(refreshError))
            ApiClient.failedQueue = []
            useAuthStore.getState().logout()
            return Promise.reject(refreshError)
          } finally {
            ApiClient.isRefreshing = false
          }
        }

        return Promise.reject(error)
      }
    )

    return instance
  }

  static handleError(error: unknown): string {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<{ message?: string }>
      if (axiosError.response) {
        return axiosError.response.data?.message || 'Server error occurred'
      } else if (axiosError.request) {
        return 'No response from server. Please check your connection.'
      } else {
        return axiosError.message || 'An unexpected error occurred'
      }
    }
    return 'An unexpected error occurred'
  }
}

export const apiClient = ApiClient.getInstance()

/**
 * Completely auth-free Axios instance for public booking endpoints.
 * No request interceptor, no token injection, no refresh logic.
 * Use this for all /booking/* and /public/* calls so logged-in users
 * never accidentally send an Authorization header to public routes.
 */
export const publicApiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// API endpoints — aligned with Sprint 01 API contract
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  },
  USERS: {
    BASE: '/users',
    ME: '/users/me',
  },
  // Public booking endpoints — served at /public/* (no auth required)
  PUBLIC: {
    CLINIC_BY_SLUG: (slug: string) => `/public/clinics/${slug}`,
    CLINIC_SLOTS: (slug: string) => `/public/clinics/${slug}/slots`,
    CLINIC_SERVICES: (slug: string) => `/public/clinics/${slug}/services`,
    DOCTOR_SLOTS: (doctorId: string) => `/public/doctors/${doctorId}/slots`,
    APPOINTMENTS: '/public/appointments',
  },
  // Internal appointments (auth required)
  APPOINTMENTS: {
    BASE: '/appointments',
    BY_ID: (id: string) => `/appointments/${id}`,
    BY_PATIENT: (patientId: string) => `/appointments/patients/${patientId}`,
    CONFIRM: (id: string) => `/appointments/${id}/confirm`,
    RESCHEDULE: (id: string) => `/appointments/${id}/reschedule`,
    CANCEL: (id: string) => `/appointments/${id}/cancel`,
    COMPLETE: (id: string) => `/appointments/${id}/complete`,
    NO_SHOW: (id: string) => `/appointments/${id}/no-show`,
  },
  DOCTORS: {
    BASE: '/doctors',
    BY_ID: (id: string) => `/doctors/${id}`,
    SCHEDULE: (id: string) => `/doctors/${id}/schedule`,
  },
  PATIENTS: {
    BASE: '/patients',
    BY_ID: (id: string) => `/patients/${id}`,
  },
  CLINICS: {
    BASE: '/clinics',
    BY_ID: (id: string) => `/clinics/${id}`,
    SETTINGS: (id: string) => `/clinics/${id}/settings`,
    STATS: (id: string) => `/clinics/${id}/stats`,
    USERS: (id: string) => `/clinics/${id}/users`,
    ONBOARD: '/admin/clinics/onboard',
  },
  ADMIN: {
    USERS: '/admin/users',
    USERS_BY_ID: (id: string) => `/admin/users/${id}`,
    AUDIT_LOGS: '/admin/audit-logs',
    SETTINGS: '/admin/settings',
  },
  // Super Admin audit logs
  AUDIT_LOGS: {
    BASE: '/audit-logs',
    BY_ID: (id: string) => `/audit-logs/${id}`,
  },
  // Clinic Admin audit logs — tenant-isolated, role-gated to CLINIC_ADMIN
  CLINIC_AUDIT_LOGS: {
    BASE: '/clinic-admin/audit-logs',
    BY_ID: (id: string) => `/clinic-admin/audit-logs/${id}`,
    RECENT_ACTIVITIES: '/clinic-admin/dashboard/recent-activities',
  },
  SETTINGS: {
    BASE: '/settings',
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    BY_ID: (id: string) => `/notifications/${id}`,
    READ: (id: string) => `/notifications/${id}/read`,
  },
  PROFILE: {
    BASE: '/profile',
    CHANGE_PASSWORD: '/profile/change-password',
  },
  DASHBOARD: {
    BASE: '/dashboard',
  },
  AVAILABILITY: {
    BASE: '/availability',
    CONTEXT: '/availability/context',
    CONTEXT_SCHEDULE: '/availability/context/schedule',
    CONTEXT_CALENDAR: '/availability/context/calendar',
    CONTEXT_LEAVES: '/availability/context/leaves',
    CONTEXT_LEAVE_CONFLICTS: '/availability/context/leaves/conflicts',
    CONTEXT_HOLIDAYS: '/availability/context/holidays',
    CONTEXT_HOLIDAY_BY_ID: (id: string) => `/availability/context/holidays/${id}`,
    CONTEXT_LEAVE_BY_ID: (id: string) => `/availability/context/leaves/${id}`,
    CONTEXT_SLOTS: '/availability/context/slots',
    HOLIDAYS: '/availability/holidays',
    LEAVES: '/availability/leaves',
    LEAVE_CONFLICTS: '/availability/leaves/conflicts',
    SCHEDULE: '/availability/schedule',
    SLOTS: '/availability/slots',
  },
  STAFF: {
    BASE: '/staff',
    BY_ID: (id: string) => `/staff/${id}`,
  },
  SERVICES: {
    BASE: '/services/context',
    BY_ID: (id: string) => `/services/${id}`,
  },
  SUBSCRIPTION_PLANS: {
    BASE: '/admin/subscription-plans',
    BY_ID: (id: string) => `/admin/subscription-plans/${id}`,
    TOGGLE: (id: string) => `/admin/subscription-plans/${id}/toggle`,
  },
  CLINIC_SUBSCRIPTIONS: {
    BY_CLINIC: (clinicId: string) => `/admin/clinics/${clinicId}/subscription`,
    ASSIGN: (clinicId: string) => `/admin/clinics/${clinicId}/subscription/assign`,
    EXTEND_TRIAL: (clinicId: string) => `/admin/clinics/${clinicId}/subscription/extend-trial`,
    CANCEL: (clinicId: string) => `/admin/clinics/${clinicId}/subscription/cancel`,
  },
  DRUGS: {
    SEARCH: '/drugs/search',
  },
  PRESCRIPTIONS: {
    BY_APPOINTMENT: (appointmentId: string) => `/appointments/${appointmentId}/prescription`,
    BY_PATIENT: (patientId: string) => `/patients/${patientId}/prescriptions`,
    BY_ID: (id: string) => `/prescriptions/${id}`,
    PDF: (id: string) => `/prescriptions/${id}/pdf`,
  },
}