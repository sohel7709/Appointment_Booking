export interface Patient {
  id: string
  clinicId: string
  name: string
  mobile: string
  email?: string
  gender?: 'male' | 'female' | 'other'
  dob?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface CreatePatientData {
  clinicId: string
  name: string
  mobile: string
  email?: string
  gender?: 'male' | 'female' | 'other'
  dob?: string
  notes?: string
}

export interface UpdatePatientData extends CreatePatientData {
  id: string
}

export interface PatientAppointment {
  id: string
  patientId: string
  doctorId: string
  serviceId: string
  date: string
  time: string
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show'
  notes?: string
  createdAt: string
}