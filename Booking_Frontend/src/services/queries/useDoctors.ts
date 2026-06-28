import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { Doctor, ApiResponse, PaginatedResponse, PaginationParams, TimeSlot } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

interface GetDoctorsParams extends PaginationParams {
  specialization?: string
  clinicId?: string
}

type SpringPage<T> = {
  content: T[]
  number: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

const normalizeDoctor = (doc: any): Doctor => ({
  id: String(doc.id ?? ''),
  email: String(doc.email ?? ''),
  firstName: String(doc.firstName ?? ''),
  lastName: String(doc.lastName ?? ''),
  role: 'doctor' as const,
  isActive: doc.isActive ?? doc.active ?? false,
  phone: doc.phone ?? undefined,
  clinicId: doc.clinicId ?? undefined,
  specialization: doc.specialization ?? undefined,
  qualification: doc.qualification ?? undefined,
  experience: doc.experience ?? undefined,
  bio: doc.bio ?? undefined,
  createdAt: String(doc.createdAt ?? ''),
  updatedAt: String(doc.updatedAt ?? ''),
})

const normalizePage = (payload: any): PaginatedResponse<Doctor> => {
  if ('content' in payload) {
    return {
      data: payload.content.map(normalizeDoctor),
      pagination: {
        page: payload.number + 1,
        limit: payload.size,
        total: payload.totalElements,
        totalPages: payload.totalPages,
        hasNextPage: !payload.last,
        hasPrevPage: !payload.first,
      },
    }
  }
  if (Array.isArray(payload)) {
    return { data: payload.map(normalizeDoctor), pagination: { page: 1, limit: payload.length, total: payload.length, totalPages: 1, hasNextPage: false, hasPrevPage: false } }
  }
  return payload
}

const getDoctors = async (params: GetDoctorsParams = {}): Promise<PaginatedResponse<Doctor>> => {
  const response = await apiClient.get<ApiResponse<PaginatedResponse<Doctor> | SpringPage<Doctor> | Doctor[]>>(
    API_ENDPOINTS.DOCTORS.BASE,
    { params }
  )
  return normalizePage(response.data.data)
}

const getDoctorById = async (id: string): Promise<Doctor> => {
  const response = await apiClient.get<ApiResponse<Doctor>>(
    API_ENDPOINTS.DOCTORS.BY_ID(id)
  )
  return response.data.data
}

const getDoctorSchedule = async (id: string): Promise<TimeSlot[]> => {
  const response = await apiClient.get<ApiResponse<TimeSlot[]>>(
    API_ENDPOINTS.DOCTORS.SCHEDULE(id)
  )
  return response.data.data
}

// Hooks
export function useDoctors(params: GetDoctorsParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.DOCTORS, params],
    queryFn: () => getDoctors(params),
    retry: 2,
  })
}

export function useDoctor(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.DOCTOR, id],
    queryFn: () => getDoctorById(id),
    enabled: !!id,
    retry: 2,
  })
}

export function useDoctorSchedule(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.DOCTOR_SCHEDULE, id],
    queryFn: () => getDoctorSchedule(id),
    enabled: !!id,
    retry: 2,
  })
}