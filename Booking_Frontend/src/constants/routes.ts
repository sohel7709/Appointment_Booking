export const ROUTES = {
  // Public
  HOME: '/',
  ABOUT: '/about',
  SERVICES: '/services',
  DOCTORS: '/doctors',
  CONTACT: '/contact',
  BOOK_APPOINTMENT: '/book-appointment',

  // Auth
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',

  // Patient
  PATIENT_DASHBOARD: '/patient/dashboard',

  // Doctor
  DOCTOR_DASHBOARD: '/doctor/dashboard',
  DOCTOR_APPOINTMENTS: '/doctor/appointments',
  AVAILABILITY: '/availability',
  AVAILABILITY_DETAIL: '/availability/:doctorId',
  APPOINTMENT_CREATE: '/appointments/create',

  // Receptionist
  RECEPTIONIST_DASHBOARD: '/receptionist/dashboard',
  APPOINTMENTS: '/appointments',
  APPOINTMENT_DETAIL: '/appointments/:id',

  // Clinic Admin
  CLINIC_ADMIN_DASHBOARD: '/admin/dashboard',
  CLINIC_AUDIT_LOGS: '/settings/audit-logs',

  // Super Admin
  SUPER_ADMIN_DASHBOARD: '/platform/dashboard',

  // Super Admin - Clinics
  CLINICS: '/admin/clinics',
  CLINIC_CREATE: '/admin/clinics/create',
  CLINIC_EDIT: '/admin/clinics/edit',
  CLINIC_DETAIL: '/admin/clinics',
  CLINIC_SETTINGS: '/admin/clinics/:clinicId/settings',
  SETTINGS: '/settings',
  NOTIFICATIONS: '/notifications',
  CALENDAR: '/calendar',
  PROFILE: '/profile',

  // Super Admin - Users
  ADMIN_USERS: '/admin/users',

  // Clinic Admin (managed by Super Admin)
  CLINIC_ADMIN_CREATE: '/admin/clinics/:clinicId/admin/create',

  // Super Admin - Audit Logs
  AUDIT_LOGS: '/admin/audit-logs',

  // Super Admin - System Settings
  SYSTEM_SETTINGS: '/admin/settings',

  // Super Admin - Subscriptions
  SUBSCRIPTION_PLANS: '/admin/subscriptions/plans',
  SUBSCRIPTION_PLAN_CREATE: '/admin/subscriptions/plans/create',
  SUBSCRIPTION_PLAN_EDIT: '/admin/subscriptions/plans/edit',
  CLINIC_SUBSCRIPTIONS: '/admin/subscriptions/clinics',

  // Staff
  STAFF: '/staff',
  STAFF_CREATE: '/staff/create',
  STAFF_EDIT: '/staff/edit',

  // Services (Clinic Admin)
  CLINIC_SERVICES: '/admin/services',
  SERVICE_CREATE: '/admin/services/create',
  SERVICE_EDIT: '/admin/services/edit',

  // Patients (Clinic Admin)
  PATIENTS: '/patients',
  PATIENT_CREATE: '/patients/create',
  PATIENT_EDIT: '/patients/edit',
  PATIENT_PROFILE: '/patients/profile',

  // Prescriptions
  PRESCRIPTIONS: '/prescriptions',
  PRESCRIPTION_VIEW: '/appointments/:id/prescription',

  // Error pages
  NOT_FOUND: '/404',
  FORBIDDEN: '/403',
  INTERNAL_SERVER_ERROR: '/500',
} as const

export const PUBLIC_ROUTES = [
  ROUTES.HOME,
  ROUTES.ABOUT,
  ROUTES.SERVICES,
  ROUTES.DOCTORS,
  ROUTES.CONTACT,
  ROUTES.BOOK_APPOINTMENT,
  ROUTES.LOGIN,
  ROUTES.REGISTER,
  ROUTES.FORGOT_PASSWORD,
]

export const AUTH_ROUTES = [
  ROUTES.LOGIN,
  ROUTES.REGISTER,
  ROUTES.FORGOT_PASSWORD,
]

export const ROLE_ROUTES = {
  patient: [ROUTES.PATIENT_DASHBOARD],
  doctor: [ROUTES.DOCTOR_DASHBOARD, ROUTES.AVAILABILITY, ROUTES.PATIENTS],
  receptionist: [ROUTES.RECEPTIONIST_DASHBOARD, ROUTES.PATIENTS, ROUTES.APPOINTMENTS, ROUTES.AVAILABILITY],
  clinic_admin: [
    ROUTES.CLINIC_ADMIN_DASHBOARD,
    ROUTES.APPOINTMENTS,
    ROUTES.PATIENTS,
    ROUTES.CLINIC_SERVICES,
    ROUTES.STAFF,
    ROUTES.AVAILABILITY,
  ],
  super_admin: [ROUTES.SUPER_ADMIN_DASHBOARD],
}