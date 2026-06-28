import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, UserRole, LoginCredentials, RegisterData, AuthResponse } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'


interface AuthStore {

  user: User | null
  token: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  login: (credentials: LoginCredentials) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => void
  setUser: (user: User) => void
  setToken: (token: string) => void
  setRefreshToken: (refreshToken: string) => void
  setLoading: (isLoading: boolean) => void
  setError: (error: string | null) => void
  clearAuth: () => void
}

function mapBackendAuthToFrontendAuth(payload: any): AuthResponse {
  // Backend response (high level) from docs:


  // { accessToken, refreshToken, tokenType, expiresIn, userId, email, role, clinicId, fullName }
  const token = payload?.accessToken ?? payload?.token
  const refreshToken = payload?.refreshToken

  const role = (payload?.role as string)?.toLowerCase() as UserRole
  const email = payload?.email ?? payload?.user?.email
  const id = payload?.userId ?? payload?.userId?.toString?.() ?? payload?.user?.id

  const fullName: string | undefined = payload?.fullName ?? payload?.full_name ?? payload?.user?.fullName
  const [firstName, ...rest] = (fullName ?? '').trim().split(/\s+/).filter(Boolean)
  const lastName = rest.join(' ') || (payload?.lastName ?? '')


  const user: User = {
    id: String(id ?? ''),
    email: String(email ?? ''),
    firstName: String(firstName ?? payload?.firstName ?? ''),
    lastName: String(lastName || (payload?.lastName ?? '')),

    role,
    phone: payload?.phone ?? payload?.user?.phone,
    clinicId: payload?.clinicId ?? payload?.user?.clinicId,
    clinicName: payload?.clinicName ?? payload?.clinic?.name ?? payload?.user?.clinicName ?? undefined,
    isActive: payload?.isActive ?? true,
    createdAt: payload?.createdAt ?? payload?.created_at ?? new Date().toISOString(),
    updatedAt: payload?.updatedAt ?? payload?.updated_at ?? new Date().toISOString(),
    avatar: payload?.avatar ?? payload?.user?.avatar,
  }

  return {
    user,
    token: String(token ?? ''),
    refreshToken: String(refreshToken ?? ''),
  }
}


export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (credentials: LoginCredentials) => {
        set({ isLoading: true, error: null })
        try {
          const response = await apiClient.post(API_ENDPOINTS.AUTH.LOGIN, credentials)
          const auth = mapBackendAuthToFrontendAuth(response.data?.data ?? response.data)
          set({
            user: auth.user,
            token: auth.token,
            refreshToken: auth.refreshToken,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error: any) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : 'Login failed',
          })
          throw error
        }
      },


      register: async (data: RegisterData) => {
        set({ isLoading: true, error: null })
        try {
          const response = await apiClient.post(API_ENDPOINTS.AUTH.REGISTER, data)
          const auth = mapBackendAuthToFrontendAuth(response.data?.data ?? response.data)
          set({
            user: auth.user,
            token: auth.token,
            refreshToken: auth.refreshToken,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : 'Registration failed',
          })
          throw error
        }
      },


      logout: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          error: null,
        })
      },

      setUser: (user: User) => set({ user }),

      setToken: (token: string) => set({ token }),

      setRefreshToken: (refreshToken: string) => set({ refreshToken }),

      setLoading: (isLoading: boolean) => set({ isLoading }),

      setError: (error: string | null) => set({ error }),

      clearAuth: () => set({
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      }),
    }),
    {
      name: 'clinicflow_auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      // Normalize role to lowercase during rehydration (handles old persisted uppercase data)
      merge: (persisted: any, current: any) => {
        if (persisted?.user?.role) {
          persisted.user.role = persisted.user.role.toLowerCase()
        }
        return { ...current, ...persisted }
      },
    }
  )
)