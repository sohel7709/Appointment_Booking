import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { AvailabilitySettings, Holiday, Leave, SlotInfo, CreateHolidayData, CreateLeaveData, UpdateScheduleData, DoctorScheduleResponse, LeaveConflictResponse, ApiResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'
import { useAuthStore } from '@/store'

/**
 * Returns the clinicId to pass as a query parameter.
 * For SUPER_ADMIN users (no clinicId in JWT), the value from the auth store is used.
 * For clinic-scoped users (CLINIC_ADMIN, DOCTOR, RECEPTIONIST), the backend
 * resolves clinicId from the JWT, so this param is harmless but ensures
 * SUPER_ADMIN requests don't fail with a 400.
 */
function getClinicIdParam(): string | undefined {
  return useAuthStore.getState().user?.clinicId ?? undefined
}

// Query functions
// When doctorId is provided (clinic_admin viewing a specific doctor) use the explicit doctor endpoint.
// When absent (doctor viewing their own page) use the context-aware endpoint resolved from JWT.
const getAvailability = async (doctorId?: string): Promise<AvailabilitySettings> => {
  const url = doctorId
    ? `${API_ENDPOINTS.AVAILABILITY.BASE}/${doctorId}`
    : API_ENDPOINTS.AVAILABILITY.CONTEXT_SCHEDULE
  const response = await apiClient.get<ApiResponse<AvailabilitySettings>>(url, {
    params: doctorId ? {} : { clinicId: getClinicIdParam() },
  })
  return response.data.data
}

const getHolidays = async (doctorId?: string): Promise<Holiday[]> => {
  const url = doctorId
    ? `${API_ENDPOINTS.AVAILABILITY.BASE}/${doctorId}/holidays`
    : API_ENDPOINTS.AVAILABILITY.CONTEXT_HOLIDAYS
  const response = await apiClient.get<ApiResponse<Holiday[]>>(url, {
    params: doctorId ? {} : { clinicId: getClinicIdParam() },
  })
  return response.data.data
}

const getLeaves = async (doctorId?: string): Promise<Leave[]> => {
  const url = doctorId
    ? `${API_ENDPOINTS.AVAILABILITY.BASE}/${doctorId}/leaves`
    : API_ENDPOINTS.AVAILABILITY.CONTEXT_LEAVES
  const response = await apiClient.get<ApiResponse<Leave[]>>(url, {
    params: doctorId ? {} : { clinicId: getClinicIdParam() },
  })
  return response.data.data
}

const getSlots = async (doctorId: string, date: string): Promise<SlotInfo[]> => {
  if (!doctorId || !date) return []
  const response = await apiClient.get<ApiResponse<SlotInfo[]>>(
    API_ENDPOINTS.AVAILABILITY.SLOTS,
    { params: { doctorId, date } }
  )
  return response.data.data
}

// Mutations
// doctorId present = clinic_admin saving for a specific doctor (/availability/{id}/schedule)
// doctorId absent  = doctor saving their own context-aware schedule (/availability/context/schedule)
const saveSchedule = async (data: UpdateScheduleData & { doctorId?: string }): Promise<AvailabilitySettings> => {
  const { doctorId, ...payload } = data
  const url = doctorId
    ? `${API_ENDPOINTS.AVAILABILITY.BASE}/${doctorId}/schedule`
    : API_ENDPOINTS.AVAILABILITY.CONTEXT_SCHEDULE
  const response = await apiClient.post<ApiResponse<AvailabilitySettings>>(url, payload, {
    params: doctorId ? {} : { clinicId: getClinicIdParam() },
  })
  return response.data.data
}

const addHoliday = async (data: CreateHolidayData): Promise<Holiday> => {
  const response = await apiClient.post<ApiResponse<Holiday>>(
    API_ENDPOINTS.AVAILABILITY.CONTEXT_HOLIDAYS,
    data,
    { params: { clinicId: getClinicIdParam() } }
  )
  return response.data.data
}

const deleteHoliday = async (id: string): Promise<void> => {
  await apiClient.delete(API_ENDPOINTS.AVAILABILITY.CONTEXT_HOLIDAY_BY_ID(id), {
    params: { clinicId: getClinicIdParam() },
  })
}

const requestLeave = async (data: CreateLeaveData): Promise<Leave> => {
  const response = await apiClient.post<ApiResponse<Leave>>(
    API_ENDPOINTS.AVAILABILITY.CONTEXT_LEAVES,
    data,
    { params: { clinicId: getClinicIdParam() } }
  )
  return response.data.data
}

const deleteLeave = async ({ id, asAdmin }: { id: string; asAdmin?: boolean }): Promise<void> => {
  const url = asAdmin
    ? `${API_ENDPOINTS.AVAILABILITY.LEAVES}/${id}`
    : API_ENDPOINTS.AVAILABILITY.CONTEXT_LEAVE_BY_ID(id)
  await apiClient.delete(url, {
    params: asAdmin ? {} : { clinicId: getClinicIdParam() },
  })
}

// Combined schedule calendar view
const getDoctorSchedule = async (params: {
  startDate?: string
  endDate?: string
}): Promise<DoctorScheduleResponse> => {
  const response = await apiClient.get<ApiResponse<DoctorScheduleResponse>>(
    API_ENDPOINTS.AVAILABILITY.CONTEXT_CALENDAR,
    { params: { ...params, clinicId: getClinicIdParam() } }
  )
  return response.data.data
}

// Leave conflict check (exported for direct use in handlers)
export const checkLeaveConflicts = async (
  startDate: string,
  endDate: string
): Promise<LeaveConflictResponse> => {
  const response = await apiClient.get<ApiResponse<LeaveConflictResponse>>(
    API_ENDPOINTS.AVAILABILITY.CONTEXT_LEAVE_CONFLICTS,
    { params: { startDate, endDate, clinicId: getClinicIdParam() } }
  )
  return response.data.data
}

// Hooks
export function useAvailability(doctorId?: string) {
  return useQuery({
    queryKey: doctorId ? [...QUERY_KEYS.AVAILABILITY, doctorId] : QUERY_KEYS.AVAILABILITY,
    queryFn: () => getAvailability(doctorId),
    retry: 2,
  })
}

export function useHolidays(doctorId?: string) {
  return useQuery({
    queryKey: doctorId ? [...QUERY_KEYS.HOLIDAYS, doctorId] : QUERY_KEYS.HOLIDAYS,
    queryFn: () => getHolidays(doctorId),
    retry: 2,
  })
}

export function useLeaves(doctorId?: string) {
  return useQuery({
    queryKey: doctorId ? [...QUERY_KEYS.LEAVES, doctorId] : QUERY_KEYS.LEAVES,
    queryFn: () => getLeaves(doctorId),
    retry: 2,
  })
}

export function useGetSlots(doctorId: string, date: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SLOTS, doctorId, date],
    queryFn: () => getSlots(doctorId, date),
    enabled: !!doctorId && !!date,
    retry: 2,
  })
}

export function useUpdateSchedule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: saveSchedule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AVAILABILITY })
    },
  })
}

export function useAddHoliday() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: addHoliday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.HOLIDAYS })
    },
  })
}

export function useDeleteHoliday() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteHoliday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.HOLIDAYS })
    },
  })
}

export function useRequestLeave() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: requestLeave,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEAVES })
    },
  })
}

export function useDeleteLeave() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, asAdmin }: { id: string; asAdmin?: boolean }) =>
      deleteLeave({ id, asAdmin }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEAVES })
    },
  })
}

export function useAvailabilitySchedule(params: {
  startDate?: string
  endDate?: string
  enabled?: boolean
}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SCHEDULE, params.startDate, params.endDate],
    queryFn: () => getDoctorSchedule(params),
    enabled: params.enabled ?? true,
    retry: 2,
  })
}

export function useLeaveConflicts(
  startDate: string,
  endDate: string
) {
  return useQuery({
    queryKey: [...QUERY_KEYS.LEAVES, 'conflicts', startDate, endDate],
    queryFn: () => checkLeaveConflicts(startDate, endDate),
    enabled: !!startDate && !!endDate,
    retry: 2,
  })
}