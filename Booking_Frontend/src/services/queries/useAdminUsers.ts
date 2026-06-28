import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { User, UserRole, ApiResponse, PaginatedResponse, PaginationParams, PaginationMeta } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

interface GetAdminUsersParams extends PaginationParams {
  search?: string
  role?: string
  isActive?: boolean
}

const normalizeUser = (user: any): User => ({
  id: String(user.id ?? user._id ?? ''),
  email: String(user.email ?? ''),
  firstName: String(user.firstName ?? user.first_name ?? ''),
  lastName: String(user.lastName ?? user.last_name ?? ''),
  role: String(user.role ?? '').toLowerCase() as UserRole,
  phone: user.phone ?? user.mobile,
  avatar: user.avatar,
  clinicId: user.clinicId ?? user.clinic_id,
  isActive: user.isActive ?? user.active ?? true,
  createdAt: String(user.createdAt ?? user.created_at ?? new Date().toISOString()),
  updatedAt: String(user.updatedAt ?? user.updated_at ?? new Date().toISOString()),
})

interface UpdateUserStatusData {
  userId: string
  isActive: boolean
}

interface ResetPasswordData {
  userId: string
  newPassword: string
}

// Query functions
type AdminUsersResponsePayload =
  | PaginatedResponse<User>
  | User[]
  | { users?: User[]; pagination?: PaginationMeta; total?: number; page?: number; limit?: number; totalPages?: number; hasNextPage?: boolean; hasPrevPage?: boolean }

const normalizeAdminUsersPayload = (
  payload: AdminUsersResponsePayload | undefined,
  params: GetAdminUsersParams
): PaginatedResponse<User> => {
  if (Array.isArray(payload)) {
    return {
      data: payload,
      pagination: {
        page: params.page || 1,
        limit: params.limit || payload.length,
        total: payload.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }
  }

  const normalized = payload as {
    data?: User[]
    users?: User[]
    total?: number
    page?: number
    limit?: number
    totalPages?: number
    hasNextPage?: boolean
    hasPrevPage?: boolean
  }

  const users = Array.isArray(normalized.data)
    ? normalized.data
    : Array.isArray(normalized.users)
    ? normalized.users
    : []

  const normalizedUsers = users.map(normalizeUser)
  const total = typeof normalized.total === 'number' ? normalized.total : normalizedUsers.length
  const page = typeof normalized.page === 'number' ? normalized.page : params.page || 1
  const limit = typeof normalized.limit === 'number' ? normalized.limit : params.limit || users.length
  const totalPages = typeof normalized.totalPages === 'number' ? normalized.totalPages : Math.max(1, Math.ceil(total / limit))

  return {
    data: normalizedUsers,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: typeof normalized.hasNextPage === 'boolean' ? normalized.hasNextPage : page < totalPages,
      hasPrevPage: typeof normalized.hasPrevPage === 'boolean' ? normalized.hasPrevPage : page > 1,
    },
  }
}

const getAdminUsers = async (params: GetAdminUsersParams = {}): Promise<PaginatedResponse<User>> => {
  const { isActive, ...rest } = params
  const requestParams = {
    ...rest,
    page: Math.max((params.page || 1) - 1, 0),
    role: params.role?.toUpperCase(),
    active: isActive,
  }

  const response = await apiClient.get<ApiResponse<AdminUsersResponsePayload>>(
    API_ENDPOINTS.ADMIN.USERS,
    { params: requestParams }
  )
  const payload = response.data.data ?? response.data
  return normalizeAdminUsersPayload(payload, params)
}

const getUserById = async (id: string): Promise<User> => {
  const response = await apiClient.get<ApiResponse<User>>(
    API_ENDPOINTS.ADMIN.USERS_BY_ID(id)
  )
  return response.data.data
}

const updateUserStatus = async (data: UpdateUserStatusData): Promise<User> => {
  const response = await apiClient.patch<ApiResponse<User>>(
    API_ENDPOINTS.ADMIN.USERS_BY_ID(data.userId),
    { active: data.isActive }
  )
  return response.data.data
}

const resetUserPassword = async (data: ResetPasswordData): Promise<void> => {
  await apiClient.post(
    `${API_ENDPOINTS.ADMIN.USERS_BY_ID(data.userId)}/reset-password`,
    { newPassword: data.newPassword }
  )
}

// Hooks
export function useAdminUsers(params: GetAdminUsersParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.ADMIN_USERS, params],
    queryFn: () => getAdminUsers(params),
    retry: 2,
  })
}

export function useAdminUser(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.ADMIN_USERS, id],
    queryFn: () => getUserById(id),
    enabled: !!id,
    retry: 2,
  })
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateUserStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN_USERS })
    },
  })
}

export function useResetUserPassword() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: resetUserPassword,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN_USERS })
    },
  })
}