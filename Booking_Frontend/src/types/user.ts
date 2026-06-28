export type UserRole = 'patient' | 'doctor' | 'receptionist' | 'clinic_admin' | 'super_admin'

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  phone?: string
  avatar?: string
  clinicId?: string
  clinicName?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Patient extends User {
  role: 'patient'
  dateOfBirth?: string
  gender?: 'male' | 'female' | 'other'
  address?: string
  medicalHistory?: string
}

export interface Doctor extends User {
  role: 'doctor'
  specialization?: string
  qualification?: string
  experience?: number
  bio?: string
  availableSlots?: TimeSlot[]
}

export interface Receptionist extends User {
  role: 'receptionist'
}

export interface ClinicAdmin extends User {
  role: 'clinic_admin'
}

export interface SuperAdmin extends User {
  role: 'super_admin'
}

export interface StaffMember {
  id: string
  email: string
  firstName: string
  lastName: string
  role: Exclude<UserRole, 'patient'>
  phone?: string
  avatar?: string
  clinicId?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface TimeSlot {
  id: string
  startTime: string
  endTime: string
  dayOfWeek: number
}

export interface AuthState {
  user: User | null
  token: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
  firstName: string
  lastName: string
  role: UserRole
  phone?: string
}

export interface AuthResponse {
  user: User
  token: string
  refreshToken: string
}