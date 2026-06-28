import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { Patient, ApiResponse, PaginatedResponse, PaginationParams, CreatePatientData, UpdatePatientData, PatientAppointment } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

interface GetPatientsParams extends PaginationParams {
  search?: string
  name?: string
  mobile?: string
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

const normalizePage = <T>(payload: PaginatedResponse<T> | SpringPage<T>): PaginatedResponse<T> => {
  if ('content' in payload) {
    return {
      data: payload.content,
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

  return payload
}

// Query functions
const getPatients = async (params: GetPatientsParams = {}): Promise<PaginatedResponse<Patient>> => {
  const { page, limit, search, name, mobile, clinicId: _clinicId, ...rest } = params
  const response = await apiClient.get<ApiResponse<PaginatedResponse<Patient> | SpringPage<Patient>>>(
    API_ENDPOINTS.PATIENTS.BASE,
    {
      params: {
        ...rest,
        page: page ? page - 1 : undefined,
        size: limit,
        searchName: search || name,
        searchMobile: mobile,
      },
    }
  )
  return normalizePage(response.data.data)
}

const getPatientById = async (id: string): Promise<Patient> => {
  const response = await apiClient.get<ApiResponse<Patient>>(
    API_ENDPOINTS.PATIENTS.BY_ID(id)
  )
  return response.data.data
}

const getPatientAppointments = async (patientId: string): Promise<PatientAppointment[]> => {
  const response = await apiClient.get<ApiResponse<PatientAppointment[]>>(
    `${API_ENDPOINTS.PATIENTS.BY_ID(patientId)}/appointments`
  )
  return response.data.data
}

// Mutations
const createPatient = async (data: CreatePatientData): Promise<Patient> => {
  const response = await apiClient.post<ApiResponse<Patient>>(
    API_ENDPOINTS.PATIENTS.BASE,
    data
  )
  return response.data.data
}

const updatePatient = async (data: UpdatePatientData): Promise<Patient> => {
  const { id, ...rest } = data
  const response = await apiClient.put<ApiResponse<Patient>>(
    API_ENDPOINTS.PATIENTS.BY_ID(id),
    rest
  )
  return response.data.data
}

const deletePatient = async (id: string): Promise<void> => {
  await apiClient.delete(API_ENDPOINTS.PATIENTS.BY_ID(id))
}

// Hooks
export function usePatients(params: GetPatientsParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.PATIENTS, params],
    queryFn: () => getPatients(params),
    retry: 2,
  })
}

export function usePatient(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.PATIENT, id],
    queryFn: () => getPatientById(id),
    enabled: options?.enabled !== false && !!id,
    retry: 2,
  })
}

export function usePatientAppointments(patientId: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.APPOINTMENTS_BY_PATIENT, patientId],
    queryFn: () => getPatientAppointments(patientId),
    enabled: options?.enabled !== false && !!patientId,
    retry: 2,
  })
}

export function useCreatePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createPatient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PATIENTS })
    },
  })
}

export function useUpdatePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updatePatient,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PATIENTS })
      queryClient.setQueryData([...QUERY_KEYS.PATIENT, data.id], data)
    },
  })
}

export function useDeletePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deletePatient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PATIENTS })
    },
  })
}
