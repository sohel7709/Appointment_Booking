import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

interface DashboardState {
  dateRange: 'today' | 'week' | 'month' | 'year'
  setDateRange: (range: 'today' | 'week' | 'month' | 'year') => void
}

export const useDashboardStore = create<DashboardState>()(
  devtools(
    (set) => ({
      dateRange: 'month',
      setDateRange: (range) => set({ dateRange: range }),
    }),
    { name: 'dashboard-store' }
  )
)