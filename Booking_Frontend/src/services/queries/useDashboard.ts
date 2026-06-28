import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { DashboardStats, RecentActivity, UpcomingAppointment, ApiResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

export interface ClinicDashboardMetrics extends DashboardStats {
  clinicId?: string
  date?: string
  todaysRevenue?: number
  upcomingAppointments?: number
}

const normalizeDashboardMetrics = (metrics: ClinicDashboardMetrics): ClinicDashboardMetrics => ({
  clinicId: metrics.clinicId,
  date: metrics.date,
  todayAppointments: Number(metrics.todayAppointments ?? 0),
  pendingAppointments: Number(metrics.pendingAppointments ?? 0),
  completedAppointments: Number(metrics.completedAppointments ?? 0),
  cancelledAppointments: Number(metrics.cancelledAppointments ?? 0),
  totalPatients: Number(metrics.totalPatients ?? 0),
  totalDoctors: Number(metrics.totalDoctors ?? 0),
  todaysRevenue: Number(metrics.todaysRevenue ?? 0),
  upcomingAppointments: Number(metrics.upcomingAppointments ?? 0),
})

// Get dashboard stats
const getDashboardStats = async (): Promise<DashboardStats> => {
  const response = await apiClient.get<ApiResponse<DashboardStats>>(
    '/dashboard/stats'
  )
  return response.data.data
}

const getClinicDashboardMetrics = async (): Promise<ClinicDashboardMetrics> => {
  const response = await apiClient.get<ApiResponse<ClinicDashboardMetrics>>(
    API_ENDPOINTS.DASHBOARD.BASE
  )
  return normalizeDashboardMetrics(response.data.data)
}

// Get recent activity
const getRecentActivity = async (): Promise<RecentActivity[]> => {
  const response = await apiClient.get<ApiResponse<RecentActivity[]>>(
    '/dashboard/activity'
  )
  return response.data.data
}

// Get upcoming appointments
const getUpcomingAppointments = async (): Promise<UpcomingAppointment[]> => {
  const response = await apiClient.get<ApiResponse<UpcomingAppointment[]>>(
    '/dashboard/upcoming-appointments'
  )
  return response.data.data
}

// Get today's appointments
const getTodaysAppointments = async () => {
  const response = await apiClient.get<ApiResponse<{
    data: { id: string; patientId: string; doctorId: string; date: string; startTime: string; endTime: string; status: string }[]
    count: number
  }>>(
    '/dashboard/today-appointments'
  )
  return response.data.data
}

// Get chart data
const getChartData = async (type: 'weekly' | 'monthly' = 'weekly') => {
  const response = await apiClient.get<ApiResponse<{ labels: string[]; values: number[] }>>(
    `/dashboard/chart/${type}`
  )
  return response.data.data
}

// Hooks

export function useDashboardStats() {
  return useQuery({
    queryKey: [...QUERY_KEYS.DASHBOARD, 'stats'],
    queryFn: getDashboardStats,
  })
}

export function useClinicDashboardMetrics() {
  return useQuery({
    queryKey: [...QUERY_KEYS.DASHBOARD, 'clinic-admin'],
    queryFn: getClinicDashboardMetrics,
    retry: 2,
  })
}

export function useRecentActivity() {
  return useQuery({
    queryKey: [...QUERY_KEYS.DASHBOARD, 'activity'],
    queryFn: getRecentActivity,
    staleTime: 30000,
  })
}

export function useUpcomingAppointments() {
  return useQuery({
    queryKey: [...QUERY_KEYS.DASHBOARD, 'upcoming'],
    queryFn: getUpcomingAppointments,
  })
}

export function useTodaysAppointments() {
  return useQuery({
    queryKey: [...QUERY_KEYS.DASHBOARD, 'today'],
    queryFn: getTodaysAppointments,
  })
}

export function useChartData(type: 'weekly' | 'monthly' = 'weekly') {
  return useQuery({
    queryKey: [...QUERY_KEYS.DASHBOARD, 'chart', type],
    queryFn: () => getChartData(type),
  })
}