export interface TimeSlot {
  id?: string
  startTime: string
  endTime: string
}

export interface Session {
  startTime: string
  endTime: string
}

export interface ScheduleDay {
  dayOfWeek: string // "MONDAY" | "TUESDAY" | ...
  working: boolean
  sessions: Session[]
}

export interface WeeklySchedule {
  id: string
  doctorId: string
  dayOfWeek: string
  slots: TimeSlot[]
  isAvailable: boolean
}

export interface Holiday {
  id: string
  doctorId: string | null
  date: string
  reason?: string
  holidayName?: string
  isFullDay: boolean
  startTime?: string | null
  endTime?: string | null
}

export interface Leave {
  id: string
  doctorId: string
  startDate: string
  endDate: string
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

export interface AvailabilitySettings {
  id?: string
  clinicId?: string
  doctorId: string
  slotDurationMinutes?: number
  slotDuration?: number
  weeklySchedule: ScheduleDay[]
  holidays?: Holiday[]
  leaves?: Leave[]
}

export interface SlotInfo {
  startTime: string
  endTime: string
  status: 'AVAILABLE' | 'BOOKED'
}

export interface CreateHolidayData {
  holidayDate?: string
  holidayName?: string
  date?: string
  reason?: string
  isFullDay?: boolean
  startTime?: string
  endTime?: string
}

export interface CreateLeaveData {
  startDate: string
  endDate: string
  reason: string
}

export interface UpdateScheduleData {
  weeklySchedule: ScheduleDay[]
  slotDurationMinutes: number
  doctorId?: string
}

// Calendar view — matches GET /availability/context/calendar response
export interface CalendarDay {
  date: string
  dayOfWeek: number
  isWorkingDay: boolean
  isHoliday: boolean
  isOnLeave: boolean
  leaveReason?: string | null
  sessions: Session[]
  appointments: CalendarAppointment[]
}

export interface CalendarAppointment {
  appointmentId: string
  patientName?: string
  serviceName?: string
  startTime: string
  endTime: string
  status: string
}

export interface DoctorScheduleResponse {
  doctorId: string
  doctorName: string
  days: CalendarDay[]
}

// Leave conflict check — matches GET /availability/context/leaves/conflicts response
export interface ConflictAppointment {
  appointmentId: string
  patientName?: string
  date: string
  startTime: string
  endTime: string
  status: string
}

export interface LeaveConflictResponse {
  hasConflicts: boolean
  conflictCount: number
  conflictingAppointments: ConflictAppointment[]
  message: string
}