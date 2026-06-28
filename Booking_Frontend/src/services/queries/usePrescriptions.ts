import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient, API_ENDPOINTS } from '@/services/api'
import type { DrugSearchResult, PrescriptionRequest, PrescriptionResponse } from '@/types/prescription'

export function useDrugSearch(query: string) {
  return useQuery<DrugSearchResult[]>({
    queryKey: ['drugs', 'search', query],
    queryFn: async () => {
      const res = await apiClient.get(API_ENDPOINTS.DRUGS.SEARCH, { params: { q: query, limit: 10 } })
      return res.data
    },
    enabled: query.trim().length >= 2,
    staleTime: 60_000,
  })
}

export function useGetPrescription(appointmentId: string) {
  return useQuery<PrescriptionResponse>({
    queryKey: ['prescriptions', 'appointment', appointmentId],
    queryFn: async () => {
      const res = await apiClient.get(API_ENDPOINTS.PRESCRIPTIONS.BY_APPOINTMENT(appointmentId))
      return res.data
    },
    enabled: !!appointmentId,
  })
}

export function useGetPrescriptionById(prescriptionId: string) {
  return useQuery<PrescriptionResponse>({
    queryKey: ['prescriptions', prescriptionId],
    queryFn: async () => {
      const res = await apiClient.get(API_ENDPOINTS.PRESCRIPTIONS.BY_ID(prescriptionId))
      return res.data
    },
    enabled: !!prescriptionId,
  })
}

export function usePatientPrescriptions(patientId: string, page = 0, size = 10) {
  return useQuery({
    queryKey: ['prescriptions', 'patient', patientId, page],
    queryFn: async () => {
      const res = await apiClient.get(API_ENDPOINTS.PRESCRIPTIONS.BY_PATIENT(patientId), {
        params: { page, size },
      })
      return res.data
    },
    enabled: !!patientId,
  })
}

export function useCreatePrescription() {
  const queryClient = useQueryClient()
  return useMutation<PrescriptionResponse, Error, { appointmentId: string; data: PrescriptionRequest }>({
    mutationFn: async ({ appointmentId, data }) => {
      const res = await apiClient.post(API_ENDPOINTS.PRESCRIPTIONS.BY_APPOINTMENT(appointmentId), data)
      return res.data
    },
    onSuccess: (_data, { appointmentId }) => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      queryClient.invalidateQueries({ queryKey: ['prescriptions', 'appointment', appointmentId] })
    },
  })
}
