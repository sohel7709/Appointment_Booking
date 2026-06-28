export interface DashboardStats {
  todayAppointments: number
  pendingAppointments: number
  completedAppointments: number
  cancelledAppointments: number
  totalPatients: number
  totalDoctors: number
}

export interface RecentActivity {
  id: string
  type: 'appointment_created' | 'appointment_completed' | 'appointment_cancelled' | 'patient_registered' | 'booking_created'
  description: string
  timestamp: string
}

export interface UpcomingAppointment {
  id: string
  patientName: string
  doctorName: string
  date: string
  startTime: string
  endTime: string
  type: string
}

export interface ChartData {
  labels: string[]
  values: number[]
}