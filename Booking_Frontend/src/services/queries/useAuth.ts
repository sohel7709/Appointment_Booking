import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { User, LoginCredentials, RegisterData, ApiResponse, AuthResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'
import { useAuthStore } from '@/store'

// Query functions
const getCurrentUser = async (): Promise<User> => {
  const response = await apiClient.get<ApiResponse<User>>(API_ENDPOINTS.USERS.ME)
  return response.data.data
}

// Hooks
export function useCurrentUser() {
  const { isAuthenticated } = useAuthStore()

  return useQuery({
    queryKey: QUERY_KEYS.USER,
    queryFn: getCurrentUser,
    enabled: isAuthenticated,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials: LoginCredentials): Promise<AuthResponse> => {
      const response = await apiClient.post<ApiResponse<AuthResponse>>(
        API_ENDPOINTS.AUTH.LOGIN,
        credentials
      )
      return response.data.data
    },
    onSuccess: (data) => {
      const { setUser, setToken, setRefreshToken } = useAuthStore.getState()
      setUser(data.user)
      setToken(data.token)
      setRefreshToken(data.refreshToken)
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.USER })
    },
  })
}

export function useRegister() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: RegisterData): Promise<AuthResponse> => {
      const response = await apiClient.post<ApiResponse<AuthResponse>>(
        API_ENDPOINTS.AUTH.REGISTER,
        data
      )
      return response.data.data
    },
    onSuccess: (data) => {
      const { setUser, setToken, setRefreshToken } = useAuthStore.getState()
      setUser(data.user)
      setToken(data.token)
      setRefreshToken(data.refreshToken)
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.USER })
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT)
    },
    onSuccess: () => {
      useAuthStore.getState().logout()
      queryClient.clear()
    },
  })
}