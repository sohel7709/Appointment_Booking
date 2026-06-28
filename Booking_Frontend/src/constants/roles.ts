import type { UserRole } from '@/types'

export const ROLES = {
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  CLINIC_ADMIN: 'clinic_admin',
  SUPER_ADMIN: 'super_admin',
} as const

export const ROLE_LABELS: Record<UserRole, string> = {
  patient: 'Patient',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  clinic_admin: 'Clinic Admin',
  super_admin: 'Super Admin',
}

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  patient: [
    'view_appointments',
    'create_appointment',
    'cancel_own_appointment',
    'view_own_profile',
    'update_own_profile',
  ],
  doctor: [
    'view_appointments',
    'view_patients',
    'update_appointment_status',
    'view_own_profile',
    'update_own_profile',
    'view_own_schedule',
  ],
  receptionist: [
    'view_appointments',
    'create_appointment',
    'cancel_appointment',
    'update_appointment',
    'view_patients',
    'view_doctors',
    'manage_schedule',
  ],
  clinic_admin: [
    'manage_clinic',
    'view_appointments',
    'manage_appointments',
    'view_patients',
    'manage_patients',
    'view_doctors',
    'manage_doctors',
    'view_receptionists',
    'manage_receptionists',
    'view_reports',
    'manage_settings',
  ],
  super_admin: [
    'manage_platform',
    'view_all_clinics',
    'manage_clinics',
    'view_all_users',
    'manage_users',
    'view_reports',
    'manage_subscriptions',
  ],
}

export type Permission =
  | 'view_appointments'
  | 'create_appointment'
  | 'cancel_own_appointment'
  | 'cancel_appointment'
  | 'update_appointment'
  | 'update_appointment_status'
  | 'view_patients'
  | 'manage_patients'
  | 'view_doctors'
  | 'manage_doctors'
  | 'view_receptionists'
  | 'manage_receptionists'
  | 'view_own_profile'
  | 'update_own_profile'
  | 'view_own_schedule'
  | 'manage_schedule'
  | 'view_clinic'
  | 'manage_clinic'
  | 'view_settings'
  | 'manage_settings'
  | 'view_reports'
  | 'view_all_clinics'
  | 'manage_clinics'
  | 'view_all_users'
  | 'manage_users'
  | 'manage_subscriptions'
  | 'manage_platform'