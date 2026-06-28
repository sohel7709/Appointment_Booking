import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import type { ApiResponse, User, UserRole, PaginatedResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'
import { QUERY_KEYS } from '@/constants'

// Backend integration (per spec provided by user):
// - Add Clinic Admin: POST /admin/users
//   { firstName, lastName, email, password, clinicId }
// - Onboarding: POST /admin/clinics/onboard (creates clinic + admin; not used here)

interface CreateClinicAdminData {
  firstName: string
  lastName: string
  email: string
  password: string
  clinicId: string
}

// If your backend returns a specific shape, we can adjust types later.
const createClinicAdmin = async (data: CreateClinicAdminData): Promise<User> => {
  const response = await apiClient.post<ApiResponse<User>>(API_ENDPOINTS.ADMIN.USERS, data)
  return response.data.data
}

// Get all users for a specific clinic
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

const getClinicUsers = async (clinicId: string): Promise<User[]> => {
  try {
    const response = await apiClient.get<ApiResponse<User[] | PaginatedResponse<User>>>(
      API_ENDPOINTS.ADMIN.USERS,
      { params: { clinicId, limit: 100 } }
    )
    const data = response.data.data
    const users = Array.isArray(data) ? data : (data as PaginatedResponse<User>).data || []
    return users.map(normalizeUser)
  } catch {
    return []
  }
}

export function useCreateClinicAdmin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createClinicAdmin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ADMIN_USERS })
    },
  })
}

// Optional: check if a clinic admin already exists (best-effort).
// Endpoint may differ; if backend doesn't support it, we will remove this later.
const getClinicAdminByClinicId = async (clinicId: string): Promise<User | null> => {
  // Try a conventional endpoint if backend supports it.
  // If it fails, caller should treat null as "not found".
  try {
    const response = await apiClient.get<ApiResponse<User>>(`${API_ENDPOINTS.CLINICS.USERS(clinicId)}/admin`)
    return response.data.data
  } catch {
    return null
  }
}

export function useClinicAdmin(clinicId: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.ADMIN_USER, clinicId],
    queryFn: () => getClinicAdminByClinicId(clinicId),
    enabled: !!clinicId,
    retry: 1,
  })
}

export function useClinicUsers(clinicId: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.CLINIC, clinicId, 'users'],
    queryFn: () => getClinicUsers(clinicId),
    enabled: !!clinicId,
    retry: 2,
  })
}

