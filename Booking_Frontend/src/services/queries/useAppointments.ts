import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type {
  Appointment,
  CreateAppointmentData,
  UpdateAppointmentData,
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
} from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

interface GetAppointmentsParams extends PaginationParams {
  status?: string
  doctorId?: string
  patientId?: string
  startDate?: string
  endDate?: string
  date?: string
  search?: string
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

const normalizeStatus = (status: unknown): Appointment['status'] => {
  const normalized = String(status || 'PENDING').toUpperCase()
  const valid: Appointment['status'][] = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']
  return valid.includes(normalized as Appointment['status'])
    ? (normalized as Appointment['status'])
    : 'PENDING'
}

const normalizeAppointmentType = (type: unknown): Appointment['type'] => {
  const normalized = String(type || 'ONLINE_BOOKING').toUpperCase()
  const valid: Appointment['type'][] = ['ONLINE_BOOKING', 'WALK_IN', 'PHONE_BOOKING', 'EMERGENCY']
  return valid.includes(normalized as Appointment['type'])
    ? (normalized as Appointment['type'])
    : 'ONLINE_BOOKING'
}

const normalizeAppointment = (appointment: any): Appointment => ({
  id: String(appointment.id ?? ''),
  patientId: String(appointment.patientId ?? ''),
  doctorId: String(appointment.doctorId ?? ''),
  clinicId: String(appointment.clinicId ?? ''),
  date: String(appointment.date ?? appointment.appointmentDate ?? ''),
  startTime: String(appointment.startTime ?? ''),
  endTime: String(appointment.endTime ?? ''),
  status: normalizeStatus(appointment.status),
  type: normalizeAppointmentType(appointment.type ?? appointment.appointmentType),
  notes: appointment.notes ?? appointment.remarks ?? appointment.cancellationReason,
  diagnosis: appointment.diagnosis ?? undefined,
  treatment: appointment.treatment ?? undefined,
  followUpDays: appointment.followUpDays != null ? Number(appointment.followUpDays) : undefined,
  patientName: appointment.patientName ?? undefined,
  doctorName: appointment.doctorName ?? undefined,
  serviceName: appointment.serviceName ?? undefined,
  clinicName: appointment.clinicName ?? appointment.clinic?.name ?? appointment.clinicResponse?.name ?? undefined,
  createdAt: String(appointment.createdAt ?? ''),
  updatedAt: String(appointment.updatedAt ?? ''),
})

const normalizePage = <T, R>(
  payload: PaginatedResponse<T> | SpringPage<T>,
  normalize: (item: T) => R
): PaginatedResponse<R> => {
  if ('content' in payload) {
    return {
      data: payload.content.map(normalize),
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

  return {
    ...payload,
    data: payload.data.map(normalize),
  }
}

// Get appointments — GET /appointments (or /appointments/patients/{patientId} if patientId is set)
const getAppointments = async (params: GetAppointmentsParams = {}): Promise<PaginatedResponse<Appointment>> => {
  const { page, limit, startDate, endDate, status, doctorId, patientId, search, date } = params
  const requestParams: Record<string, unknown> = {
    page: page ? page - 1 : undefined,
    size: limit,
    status: status || undefined,
    doctorId: doctorId || undefined,
    date: date || startDate || endDate || undefined,
    search: search || undefined,
  }

  // Use patient-specific endpoint when filtering by patient
  const url = patientId
    ? API_ENDPOINTS.APPOINTMENTS.BY_PATIENT(patientId)
    : API_ENDPOINTS.APPOINTMENTS.BASE

  const response = await apiClient.get<ApiResponse<PaginatedResponse<any> | SpringPage<any>>>(
    url,
    { params: requestParams }
  )
  return normalizePage(response.data.data, normalizeAppointment)
}

// Get appointment by ID — GET /appointments/{id}
const getAppointmentById = async (id: string): Promise<Appointment> => {
  const response = await apiClient.get<ApiResponse<any>>(
    API_ENDPOINTS.APPOINTMENTS.BY_ID(id)
  )
  return normalizeAppointment(response.data.data)
}

// Hooks
export function useAppointments(params: GetAppointmentsParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.APPOINTMENTS, params],
    queryFn: () => getAppointments(params),
    retry: 2,
  })
}

export function useAppointment(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.APPOINTMENT, id],
    queryFn: () => getAppointmentById(id),
    enabled: !!id,
    retry: 2,
  })
}

export function useCreateAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateAppointmentData): Promise<Appointment> => {
      const payload: Record<string, unknown> = {
        doctorId: data.doctorId,
        appointmentDate: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
      }
      if (data.serviceId) payload.serviceId = data.serviceId
      if (data.patientId) payload.patientId = data.patientId
      if (data.patientName) payload.patientName = data.patientName
      if (data.mobile) payload.mobile = data.mobile
      if (data.appointmentType) payload.appointmentType = data.appointmentType
      if (data.remarks) payload.remarks = data.remarks

      const response = await apiClient.post<ApiResponse<any>>(
        API_ENDPOINTS.APPOINTMENTS.BASE,
        payload
      )
      return normalizeAppointment(response.data.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.APPOINTMENTS })
    },
  })
}

export function useUpdateAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string
      data: UpdateAppointmentData
    }): Promise<Appointment> => {
      if (data.status === 'CONFIRMED') {
        const response = await apiClient.patch<ApiResponse<any>>(
          API_ENDPOINTS.APPOINTMENTS.CONFIRM(id)
        )
        return normalizeAppointment(response.data.data)
      }

      if (data.status === 'NO_SHOW') {
        const response = await apiClient.patch<ApiResponse<any>>(
          API_ENDPOINTS.APPOINTMENTS.NO_SHOW(id)
        )
        return normalizeAppointment(response.data.data)
      }

      const response = await apiClient.patch<ApiResponse<any>>(
        API_ENDPOINTS.APPOINTMENTS.BY_ID(id),
        {
          ...data,
          ...(data.date ? { appointmentDate: data.date } : {}),
          ...(data.notes ? { remarks: data.notes } : {}),
          ...(data.status ? { status: data.status } : {}),
        }
      )
      return normalizeAppointment(response.data.data)
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.APPOINTMENTS })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.APPOINTMENT, variables.id] })
    },
  })
}

export function useCancelAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: { id: string; reason?: string } | string): Promise<Appointment> => {
      const appointmentId = typeof variables === 'string' ? variables : variables.id
      const response = await apiClient.patch<ApiResponse<any>>(
        API_ENDPOINTS.APPOINTMENTS.CANCEL(appointmentId),
        null,
        {
          params:
            typeof variables === 'string' || !variables.reason
              ? undefined
              : { cancellationReason: variables.reason },
        }
      )
      return normalizeAppointment(response.data.data)
    },
    onSuccess: (_data, variables) => {
      const appointmentId = typeof variables === 'string' ? variables : variables.id
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.APPOINTMENTS })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.APPOINTMENT, appointmentId] })
    },
  })
}

export function useCompleteAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: {
      id: string
      diagnosis?: string
      treatment?: string
      followUpDays?: number
    }): Promise<Appointment> => {
      const body: Record<string, unknown> = {}
      if (variables.diagnosis) body.diagnosis = variables.diagnosis
      if (variables.treatment) body.treatment = variables.treatment
      if (variables.followUpDays != null) body.followUpDays = variables.followUpDays

      const response = await apiClient.patch<ApiResponse<any>>(
        API_ENDPOINTS.APPOINTMENTS.COMPLETE(variables.id),
        body
      )
      return normalizeAppointment(response.data.data)
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.APPOINTMENTS })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.APPOINTMENT, variables.id] })
    },
  })
}

export function useRescheduleAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string
      data: { date: string; startTime: string; endTime: string }
    }): Promise<Appointment> => {
      const response = await apiClient.patch<ApiResponse<any>>(
        API_ENDPOINTS.APPOINTMENTS.RESCHEDULE(id),
        {
          newAppointmentDate: data.date,
          newStartTime: data.startTime,
          newEndTime: data.endTime,
        }
      )
      return normalizeAppointment(response.data.data)
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.APPOINTMENTS })
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.APPOINTMENT, variables.id] })
    },
  })
}