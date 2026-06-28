export interface Appointment {
  id: string
  bookingReference?: string
  patientId: string
  doctorId: string
  clinicId: string
  date: string
  startTime: string
  endTime: string
  status: AppointmentStatus
  type: AppointmentType
  notes?: string
  diagnosis?: string
  treatment?: string
  followUpDays?: number
  createdAt: string
  updatedAt: string
  patientName?: string
  doctorName?: string
  serviceName?: string
  clinicName?: string
}

export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'NO_SHOW'

export type AppointmentType =
  | 'ONLINE_BOOKING'
  | 'WALK_IN'
  | 'PHONE_BOOKING'

export interface TimeSlot {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string
}

export interface CreateAppointmentData {
  patientId?: string
  doctorId: string
  serviceId?: string
  clinicId?: string
  date: string
  startTime: string
  endTime: string
  appointmentType?: 'WALK_IN' | 'ONLINE_BOOKING' | 'EMERGENCY'
  patientName?: string
  mobile?: string
  remarks?: string
}

export interface UpdateAppointmentData {
  date?: string
  startTime?: string
  endTime?: string
  status?: AppointmentStatus
  notes?: string
}