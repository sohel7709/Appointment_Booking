import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { StaffMember, ApiResponse, PaginatedResponse, PaginationParams } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'
import { useAuthStore } from '@/store'

interface GetStaffParams extends PaginationParams {
  search?: string
  role?: string
  isActive?: boolean
  clinicId?: string
}

export interface CreateStaffData {
  email: string
  firstName: string
  lastName: string
  role: string // UPPERCASE: DOCTOR, RECEPTIONIST, CLINIC_ADMIN
  password: string
  phone?: string
  clinicId: string
  active: boolean
}

interface UpdateStaffData {
  id: string
  email?: string
  firstName?: string
  lastName?: string
  role?: string
  password?: string
  phone?: string
  clinicId?: string
  active?: boolean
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

// Normalize staff member — backend may return `active` instead of `isActive`
const normalizeStaff = (staff: any): StaffMember => ({
  id: String(staff.id ?? ''),
  email: String(staff.email ?? ''),
  firstName: String(staff.firstName ?? ''),
  lastName: String(staff.lastName ?? ''),
  role: staff.role ?? 'doctor',
  phone: staff.phone ?? undefined,
  clinicId: staff.clinicId ?? undefined,
  isActive: staff.isActive ?? staff.active ?? false,
  createdAt: String(staff.createdAt ?? ''),
  updatedAt: String(staff.updatedAt ?? ''),
})

const normalizePage = <T>(payload: PaginatedResponse<T> | SpringPage<T>, normalizer?: (item: T) => any): PaginatedResponse<StaffMember> => {
  const norm = normalizer || ((x: T) => x as any)
  if ('content' in payload) {
    return {
      data: payload.content.map(norm),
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
    data: (payload as PaginatedResponse<T>).data.map(norm) as any,
  }
}

// Query functions
const getStaff = async (params: GetStaffParams = {}): Promise<PaginatedResponse<StaffMember>> => {
  const { page, limit, clinicId: _clinicId, ...rest } = params
  const response = await apiClient.get<ApiResponse<PaginatedResponse<any> | SpringPage<any>>>(
    API_ENDPOINTS.STAFF.BASE,
    { params: { ...rest, page: page ? page - 1 : undefined, size: limit } }
  )
  return normalizePage(response.data.data, normalizeStaff)
}

const getStaffById = async (id: string): Promise<StaffMember> => {
  const response = await apiClient.get<ApiResponse<any>>(
    API_ENDPOINTS.STAFF.BY_ID(id)
  )
  return normalizeStaff(response.data.data)
}

// Mutations
const createStaff = async (data: CreateStaffData): Promise<StaffMember> => {
  // Auto-fill clinicId from auth store if not provided
  const payload = {
    ...data,
    clinicId: data.clinicId || useAuthStore.getState().user?.clinicId || '',
    active: data.active ?? true,
  }
  const response = await apiClient.post<ApiResponse<StaffMember>>(
    API_ENDPOINTS.STAFF.BASE,
    payload
  )
  return response.data.data
}

const updateStaff = async (data: UpdateStaffData): Promise<StaffMember> => {
  const { id, ...rest } = data
  const response = await apiClient.put<ApiResponse<StaffMember>>(
    API_ENDPOINTS.STAFF.BY_ID(id),
    rest
  )
  return response.data.data
}

const activateStaff = async (id: string): Promise<StaffMember> => {
  const response = await apiClient.put<ApiResponse<StaffMember>>(
    API_ENDPOINTS.STAFF.BY_ID(id),
    { active: true }
  )
  return response.data.data
}

const deactivateStaff = async (id: string): Promise<StaffMember> => {
  const response = await apiClient.put<ApiResponse<StaffMember>>(
    API_ENDPOINTS.STAFF.BY_ID(id),
    { active: false }
  )
  return response.data.data
}

const deleteStaff = async (id: string): Promise<void> => {
  await apiClient.delete(API_ENDPOINTS.STAFF.BY_ID(id))
}

// Hooks
export function useStaff(params: GetStaffParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.STAFF, params],
    queryFn: () => getStaff(params),
    retry: 2,
  })
}

export function useStaffMember(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.STAFF_MEMBER, id],
    queryFn: () => getStaffById(id),
    enabled: options?.enabled !== false && !!id,
    retry: 2,
  })
}

export function useCreateStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createStaff,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STAFF }) },
  })
}

export function useUpdateStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateStaff,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STAFF })
      queryClient.setQueryData([...QUERY_KEYS.STAFF_MEMBER, data.id], data)
    },
  })
}

export function useActivateStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: activateStaff,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STAFF })
      queryClient.setQueryData([...QUERY_KEYS.STAFF_MEMBER, data.id], data)
    },
  })
}

export function useDeactivateStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deactivateStaff,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STAFF })
      queryClient.setQueryData([...QUERY_KEYS.STAFF_MEMBER, data.id], data)
    },
  })
}

export function useDeleteStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteStaff,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: QUERY_KEYS.STAFF }) },
  })
}