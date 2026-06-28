import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { SubscriptionPlan, CreatePlanData, UpdatePlanData, AssignPlanData, ExtendTrialData, ApiResponse, PaginatedResponse, PaginationParams } from '@/types'
import { apiClient, API_ENDPOINTS } from '@/services/api'

interface GetPlansParams extends PaginationParams {
  search?: string
  isActive?: boolean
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

// ── Subscription Plans ────────────────────────────────────────────────────────

const getSubscriptionPlans = async (params: GetPlansParams = {}): Promise<PaginatedResponse<SubscriptionPlan>> => {
  const page = Math.max((params.page || 1) - 1, 0)
  const size = params.limit || 10
  const response = await apiClient.get<ApiResponse<SpringPage<SubscriptionPlan>>>(
    API_ENDPOINTS.SUBSCRIPTION_PLANS.BASE,
    { params: { page, size, ...(params.search ? { search: params.search } : {}) } }
  )
  const springPage = response.data.data
  return {
    data: springPage.content,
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

const getSubscriptionPlanById = async (id: string): Promise<SubscriptionPlan> => {
  const response = await apiClient.get<ApiResponse<SubscriptionPlan>>(
    API_ENDPOINTS.SUBSCRIPTION_PLANS.BY_ID(id)
  )
  return response.data.data
}

const createSubscriptionPlan = async (data: CreatePlanData): Promise<SubscriptionPlan> => {
  const response = await apiClient.post<ApiResponse<SubscriptionPlan>>(
    API_ENDPOINTS.SUBSCRIPTION_PLANS.BASE,
    data
  )
  return response.data.data
}

const updateSubscriptionPlan = async ({ id, ...data }: UpdatePlanData): Promise<SubscriptionPlan> => {
  const response = await apiClient.put<ApiResponse<SubscriptionPlan>>(
    API_ENDPOINTS.SUBSCRIPTION_PLANS.BY_ID(id),
    data
  )
  return response.data.data
}

const deleteSubscriptionPlan = async (id: string): Promise<void> => {
  await apiClient.delete(API_ENDPOINTS.SUBSCRIPTION_PLANS.BY_ID(id))
}

const toggleSubscriptionPlan = async (id: string): Promise<SubscriptionPlan> => {
  const response = await apiClient.patch<ApiResponse<SubscriptionPlan>>(
    API_ENDPOINTS.SUBSCRIPTION_PLANS.TOGGLE(id)
  )
  return response.data.data
}

// ── Clinic Subscriptions ──────────────────────────────────────────────────────

const assignPlanToClinic = async ({ clinicId, ...data }: AssignPlanData & { clinicId: string }): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.CLINIC_SUBSCRIPTIONS.ASSIGN(clinicId), data)
}

const extendClinicTrial = async ({ clinicId, days }: ExtendTrialData & { clinicId: string }): Promise<void> => {
  await apiClient.patch(API_ENDPOINTS.CLINIC_SUBSCRIPTIONS.EXTEND_TRIAL(clinicId), { days })
}

const cancelClinicSubscription = async (clinicId: string): Promise<void> => {
  await apiClient.patch(API_ENDPOINTS.CLINIC_SUBSCRIPTIONS.CANCEL(clinicId))
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useSubscriptionPlans(params: GetPlansParams = {}) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SUBSCRIPTION_PLANS, params],
    queryFn: () => getSubscriptionPlans(params),
    retry: 2,
  })
}

export function useSubscriptionPlan(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SUBSCRIPTION_PLAN, id],
    queryFn: () => getSubscriptionPlanById(id),
    enabled: !!id,
    retry: 2,
  })
}

export function useCreateSubscriptionPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSubscriptionPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SUBSCRIPTION_PLANS })
    },
  })
}

export function useUpdateSubscriptionPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateSubscriptionPlan,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SUBSCRIPTION_PLANS })
      queryClient.setQueryData([...QUERY_KEYS.SUBSCRIPTION_PLAN, data.id], data)
    },
  })
}

export function useDeleteSubscriptionPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteSubscriptionPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SUBSCRIPTION_PLANS })
    },
  })
}

export function useToggleSubscriptionPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: toggleSubscriptionPlan,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SUBSCRIPTION_PLANS })
      queryClient.setQueryData([...QUERY_KEYS.SUBSCRIPTION_PLAN, data.id], data)
    },
  })
}

export function useAssignPlanToClinic() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: assignPlanToClinic,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINIC_SUBSCRIPTIONS })
    },
  })
}

export function useExtendClinicTrial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: extendClinicTrial,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINIC_SUBSCRIPTIONS })
    },
  })
}

export function useCancelClinicSubscription() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancelClinicSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINICS })
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.CLINIC_SUBSCRIPTIONS })
    },
  })
}
