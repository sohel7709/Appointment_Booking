import { create } from 'zustand'
import type { ScheduleDay, AvailabilitySettings, Session } from '@/types'

const ALL_DAYS: ScheduleDay[] = [
  { dayOfWeek: 'MONDAY', working: false, sessions: [] },
  { dayOfWeek: 'TUESDAY', working: false, sessions: [] },
  { dayOfWeek: 'WEDNESDAY', working: false, sessions: [] },
  { dayOfWeek: 'THURSDAY', working: false, sessions: [] },
  { dayOfWeek: 'FRIDAY', working: false, sessions: [] },
  { dayOfWeek: 'SATURDAY', working: false, sessions: [] },
  { dayOfWeek: 'SUNDAY', working: false, sessions: [] },
]

interface AvailabilityState {
  selectedDoctorId: string | null
  selectedDoctorName: string | null
  schedule: ScheduleDay[]
  slotDuration: number
  isLoading: boolean
  isSaving: boolean

  setSelectedDoctor: (id: string, name: string) => void
  setSettings: (settings: AvailabilitySettings) => void
  setSchedule: (schedule: ScheduleDay[]) => void
  setSlotDuration: (duration: number) => void
  updateDay: (dayOfWeek: string, working: boolean) => void
  addSession: (dayOfWeek: string, startTime: string, endTime: string) => void
  removeSession: (dayOfWeek: string, index: number) => void
  setIsLoading: (loading: boolean) => void
  setIsSaving: (saving: boolean) => void
  reset: () => void
}

export const useAvailabilityStore = create<AvailabilityState>((set) => ({
  selectedDoctorId: null,
  selectedDoctorName: null,
  schedule: [...ALL_DAYS],
  slotDuration: 30,
  isLoading: false,
  isSaving: false,

  setSelectedDoctor: (id, name) => set({ selectedDoctorId: id, selectedDoctorName: name }),
  setSettings: (settings) =>
    set({
      schedule: settings.weeklySchedule && settings.weeklySchedule.length > 0
        ? settings.weeklySchedule
        : [...ALL_DAYS],
      slotDuration: settings.slotDurationMinutes ?? settings.slotDuration ?? 30,
    }),
  setSchedule: (schedule) => set({ schedule }),
  setSlotDuration: (duration) => set({ slotDuration: duration }),
  updateDay: (dayOfWeek, working) =>
    set((state) => ({
      schedule: state.schedule.map((d) =>
        d.dayOfWeek === dayOfWeek ? { ...d, working } : d
      ),
    })),
  addSession: (dayOfWeek, startTime, endTime) =>
    set((state) => ({
      schedule: state.schedule.map((d) =>
        d.dayOfWeek === dayOfWeek
          ? { ...d, working: true, sessions: [...d.sessions, { startTime, endTime }] }
          : d
      ),
    })),
  removeSession: (dayOfWeek, index) =>
    set((state) => ({
      schedule: state.schedule.map((d) =>
        d.dayOfWeek === dayOfWeek
          ? { ...d, sessions: d.sessions.filter((_s: Session, i: number) => i !== index) }
          : d
      ),
    })),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setIsSaving: (saving) => set({ isSaving: saving }),
  reset: () =>
    set({
      selectedDoctorId: null,
      selectedDoctorName: null,
      schedule: [...ALL_DAYS],
      slotDuration: 30,
    }),
}))