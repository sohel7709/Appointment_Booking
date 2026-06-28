import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

interface ClinicFilters {
  search: string
  status: string
  plan: string
  page: number
  limit: number
}

interface ClinicState {
  filters: ClinicFilters
  selectedClinicId: string | null
  setFilters: (filters: Partial<ClinicFilters>) => void
  resetFilters: () => void
  setSelectedClinicId: (id: string | null) => void
}

const defaultFilters: ClinicFilters = {
  search: '',
  status: '',
  plan: '',
  page: 1,
  limit: 10,
}

export const useClinicStore = create<ClinicState>()(
  devtools(
    (set) => ({
      filters: defaultFilters,
      selectedClinicId: null,
      setFilters: (newFilters) =>
        set((state) => ({
          filters: { ...state.filters, ...newFilters },
        })),
      resetFilters: () => set({ filters: defaultFilters }),
      setSelectedClinicId: (id) => set({ selectedClinicId: id }),
    }),
    { name: 'clinic-store' }
  )
)