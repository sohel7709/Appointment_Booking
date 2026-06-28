import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { Clinic, ApiResponse, PaginatedResponse, PaginationParams } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

interface GetClinicsParams extends PaginationParams {
  search?: string
  isActive?: boolean
  status?: string
}

interface SpringPage<T> {
  content: T[]
  number: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

interface CreateClinicData {
  name: string
  slug?: string
  email: string
  phone: string
  plan?: string
  subscriptionPlan?: string
  adminName?: string
  adminEmail?: string
  address?: string | {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
  }
  description?: string
  logo?: string
  banner?: string
}

interface UpdateClinicData extends CreateClinicData {
  id: string
}

interface OnboardClinicData {
  firstName: string
  lastName: string
  adminEmail: string
  adminPassword: string
}

// Query functions
const getClinics = async (params: GetClinicsParams = {}): Promise<PaginatedResponse<Clinic>> => {
  const page = Math.max((params.page || 1) - 1, 0)
  const size = params.limit || 10
  const requestParams = { page, size }

  const endpoint = params.search
    ? `${API_ENDPOINTS.CLINICS.BASE}/search`
    : params.status
      ? `${API_ENDPOINTS.CLINICS.BASE}/status/${params.status}`
      : API_ENDPOINTS.CLINICS.BASE

  const response = await apiClient.get<ApiResponse<SpringPage<any>>>(endpoint, {
    params: params.search ? { ...requestParams, name: params.search } : requestParams,
  })
  const springPage = response.data.data

  return {
    data: springPage.content.map(normalizeClinic),
    pagination: {
      page: springPage.number + 1,
      limit: springPage.size,
      total: springPage.totalElements,
      totalPages: springPage.totalPages,
      hasNextPage: !springPage.last,
      hasPrevPage: !springPage.first,
    },
  }
}

const getClinicById = async (id: string): Promise<Clinic> => {
  const response = await apiClient.get<ApiResponse<any>>(
    API_ENDPOINTS.CLINICS.BY_ID(id)
  )
  return normalizeClinic(response.data.data)
}

const normalizeClinic = (clinic: any): Clinic => {
  const status = String(clinic.status || '').toUpperCase()
  const subscriptionPlan = clinic.subscriptionPlan

  return {
    ...clinic,
    isActive: clinic.isActive ?? (status === 'ACTIVE' || status === 'TRIAL'),
    subscriptionPlan:
      typeof subscriptionPlan === 'string'
        ? {
            id: subscriptionPlan,
            name: subscriptionPlan,
            description: '',
            price: 0,
            features: [],
            maxDoctors: 0,
            maxAppointmentsPerMonth: 0,
            isActive: true,
          }
        : subscriptionPlan,
    address:
      typeof clinic.address === 'string'
        ? {
            street: clinic.address,
            city: '',
            state: '',
            zipCode: '',
            country: '',
          }
        : clinic.address,
  }
}

// Mutations
const createClinic = async (data: CreateClinicData): Promise<Clinic> => {
  const { name, plan, subscriptionPlan, ...rest } = data
  const payload = {
    ...rest,
    clinicName: name,
    ...(plan || subscriptionPlan ? { subscriptionPlan: plan || subscriptionPlan } : {}),
  }

  const response = await apiClient.post<ApiResponse<Clinic>>(
    API_ENDPOINTS.CLINICS.BASE,
    payload
  )
  return response.data.data
}

const updateClinic = async (data: UpdateClinicData): Promise<Clinic> => {
  const { id, name, plan, subscriptionPlan, ...rest } = data
  const payload = {
    ...rest,
    clinicName: name,
    ...(plan || subscriptionPlan ? { subscriptionPlan: plan || subscriptionPlan } : {}),
  }

  const response = await apiClient.put<ApiResponse<any>>(
    API_ENDPOINTS.CLINICS.BY_ID(id),
    payload
  )
  return normalizeClinic(response.data.data)
}

const updateClinicPlan = async ({ id, plan }: { id: string; plan: string }): Promise<Clinic> => {
  const response = await apiClient.patch<ApiResponse<any>>(
    `${API_ENDPOINTS.CLINICS.BY_ID(id)}/plan`,
    null,
    { params: { plan } }
  )
  return normalizeClinic(response.data.data)
}

const activateClinic = async (id: string): Promise<Clinic> => {
  const response = await apiClient.patch<ApiResponse<any>>(
    `${API_ENDPOINTS.CLINICS.BY_ID(id)}/activate`
  )
  return normalizeClinic(response.data.data)
}

const suspendClinic = async (id: string): Promise<Clinic> => {
  const response = await apiClient.patch<ApiResponse<any>>(
    `${API_ENDPOINTS.CLINICS.BY_ID(id)}/suspend`
  )
  return normalizeClinic(response.data.data)
}

const deleteClinic = async (id: string): Promise<void> => {
  await apiClient.delete(API_ENDPOINTS.CLINICS.BY_ID(id))
}

const onboardClinic = async (data: OnboardClinicData): Promise<Clinic> => {
  const response = await apiClient.post<ApiResponse<Clinic>>(
    API_ENDPOINTS.CLINICS.ONBOARD,
    data
  )
  return normalizeClinic(response.data.data)
}

// Hooks
export function useClinics(params: GetClinicsParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.CLINICS, params],
    queryFn: () => getClinics(params),
    retry: 2,
  })
}

export function useClinic(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.CLINIC, id],
    queryFn: () => getClinicById(id),
    enabled: options?.enabled !== false && !!id,
    retry: 2,
  })
}

export function useCreateClinic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createClinic,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
    },
  })
}

export function useUpdateClinic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateClinic,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.setQueryData([...QUERY_KEYS.CLINIC, data.id], data)
    },
  })
}

export function useUpdateClinicPlan() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateClinicPlan,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.setQueryData([...QUERY_KEYS.CLINIC, data.id], data)
    },
  })
}

export function useActivateClinic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: activateClinic,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.setQueryData([...QUERY_KEYS.CLINIC, data.id], data)
    },
  })
}

export function useSuspendClinic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: suspendClinic,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.setQueryData([...QUERY_KEYS.CLINIC, data.id], data)
    },
  })
}

export function useDeleteClinic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteClinic,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
    },
  })
}

export function useOnboardClinic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: onboardClinic,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.setQueryData([...QUERY_KEYS.CLINIC, data.id], data)
    },
  })
}