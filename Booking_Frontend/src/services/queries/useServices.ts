import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { Service, ApiResponse, PaginatedResponse, PaginationParams, CreateServiceData, UpdateServiceData } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

interface GetServicesParams extends PaginationParams {
  search?: string
  category?: string
  isActive?: boolean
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
const getServices = async (params: GetServicesParams = {}): Promise<PaginatedResponse<Service>> => {
  const { page, limit, clinicId: _clinicId, ...rest } = params
  const response = await apiClient.get<ApiResponse<PaginatedResponse<Service> | SpringPage<Service>>>(
    API_ENDPOINTS.SERVICES.BASE,
    { params: { ...rest, page: page ? page - 1 : undefined, size: limit } }
  )
  return normalizePage(response.data.data)
}

const getServiceById = async (id: string): Promise<Service> => {
  const response = await apiClient.get<ApiResponse<Service>>(
    API_ENDPOINTS.SERVICES.BY_ID(id)
  )
  return response.data.data
}

// Mutations
const createService = async (data: CreateServiceData): Promise<Service> => {
  const response = await apiClient.post<ApiResponse<Service>>(
    API_ENDPOINTS.SERVICES.BASE,
    data
  )
  return response.data.data
}

const updateService = async (data: UpdateServiceData): Promise<Service> => {
  const { id, ...rest } = data
  const response = await apiClient.put<ApiResponse<Service>>(
    API_ENDPOINTS.SERVICES.BY_ID(id),
    rest
  )
  return response.data.data
}

const activateService = async (id: string): Promise<Service> => {
  const response = await apiClient.patch<ApiResponse<Service>>(
    API_ENDPOINTS.SERVICES.BY_ID(id),
    { isActive: true }
  )
  return response.data.data
}

const deactivateService = async (id: string): Promise<Service> => {
  const response = await apiClient.patch<ApiResponse<Service>>(
    API_ENDPOINTS.SERVICES.BY_ID(id),
    { isActive: false }
  )
  return response.data.data
}

const deleteService = async (id: string): Promise<void> => {
  await apiClient.delete(API_ENDPOINTS.SERVICES.BY_ID(id))
}

// Hooks
export function useServices(params: GetServicesParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SERVICES, params],
    queryFn: () => getServices(params),
    retry: 2,
  })
}

export function useService(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SERVICE, id],
    queryFn: () => getServiceById(id),
    enabled: options?.enabled !== false && !!id,
    retry: 2,
  })
}

export function useCreateService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SERVICES })
    },
  })
}

export function useUpdateService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateService,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SERVICES })
      queryClient.setQueryData([...QUERY_KEYS.SERVICE, data.id], data)
    },
  })
}

export function useActivateService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: activateService,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SERVICES })
      queryClient.setQueryData([...QUERY_KEYS.SERVICE, data.id], data)
    },
  })
}

export function useDeactivateService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deactivateService,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SERVICES })
      queryClient.setQueryData([...QUERY_KEYS.SERVICE, data.id], data)
    },
  })
}

export function useDeleteService() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SERVICES })
    },
  })
}
