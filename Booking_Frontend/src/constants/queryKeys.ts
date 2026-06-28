export const QUERY_KEYS = {
  // Auth
  AUTH: ['auth'] as const,
  USER: ['user'] as const,

  // Appointments
  APPOINTMENTS: ['appointments'] as const,
  APPOINTMENT: ['appointment'] as const,
  APPOINTMENTS_BY_PATIENT: ['appointments', 'patient'] as const,
  APPOINTMENTS_BY_DOCTOR: ['appointments', 'doctor'] as const,
  APPOINTMENTS_BY_DATE: ['appointments', 'date'] as const,

  // Patients
  PATIENTS: ['patients'] as const,
  PATIENT: ['patient'] as const,

  // Doctors
  DOCTORS: ['doctors'] as const,
  DOCTOR: ['doctor'] as const,
  DOCTOR_SCHEDULE: ['doctor', 'schedule'] as const,

  // Clinics
  CLINICS: ['clinics'] as const,
  CLINIC: ['clinic'] as const,
  CLINIC_SETTINGS: ['clinic', 'settings'] as const,

  // Staff
  STAFF: ['staff'] as const,
  STAFF_MEMBER: ['staff', 'member'] as const,

  // Services
  SERVICES: ['services'] as const,
  SERVICE: ['service'] as const,

  // Availability
  AVAILABILITY: ['availability'] as const,
  SCHEDULE: ['schedule'] as const,
  HOLIDAYS: ['holidays'] as const,
  LEAVES: ['leaves'] as const,
  SLOTS: ['slots'] as const,

  // Dashboard
  DASHBOARD: ['dashboard'] as const,
  DASHBOARD_STATS: ['dashboard', 'stats'] as const,

  // Admin
  ADMIN_USERS: ['admin', 'users'] as const,
  ADMIN_USER: ['admin', 'user'] as const,
  AUDIT_LOGS: ['audit', 'logs'] as const,

  // Settings & Notifications
  SETTINGS: ['settings'] as const,
  NOTIFICATIONS: ['notifications'] as const,

  // Common
  TIME_SLOTS: ['timeSlots'] as const,

  // Subscriptions
  SUBSCRIPTION_PLANS: ['subscription', 'plans'] as const,
  SUBSCRIPTION_PLAN: ['subscription', 'plan'] as const,
  CLINIC_SUBSCRIPTIONS: ['subscription', 'clinics'] as const,
} as const

export type QueryKey = (typeof QUERY_KEYS)[keyof typeof QUERY_KEYS]