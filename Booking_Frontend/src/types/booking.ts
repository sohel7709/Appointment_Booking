// ── Working hours ─────────────────────────────────────────────────────────────

export interface WorkingDay {
  dayOfWeek: string       // "MONDAY", "TUESDAY", etc. (backend)
  startTime: string
  endTime: string
  breakStart?: string
  breakEnd?: string
}

/** Legacy shape used by ClinicHeader (numeric dayOfWeek, boolean isOpen) */
export interface WorkingHours {
  dayOfWeek: number
  isOpen: boolean
  startTime?: string
  endTime?: string
}

// ── Clinic ────────────────────────────────────────────────────────────────────

export interface BookingClinic {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  email?: string
  logo?: string
  description?: string
  /** Embedded from GET /public/clinics/{slug} */
  doctors?: BookingDoctor[]
  services?: BookingService[]
  workingHours?: {
    days?: WorkingDay[]
    holidays?: string[]
  }
}

// ── Doctor ────────────────────────────────────────────────────────────────────

export interface BookingDoctor {
  id: string
  name: string
  specialization?: string   // backend field name
  specialist?: string       // kept for UI compatibility
  image?: string
  bio?: string
  experience?: number
}

// ── Service ───────────────────────────────────────────────────────────────────

export interface BookingService {
  id: string
  name: string
  description?: string
  duration: number
  price: number
}

// ── Time slot ─────────────────────────────────────────────────────────────────

/** Raw shape returned by GET /public/clinics/{slug}/slots */
export interface BackendTimeSlot {
  startTime: string
  endTime: string
  status: 'AVAILABLE' | 'BOOKED'
}

/** Shape used throughout the booking UI */
export interface BookingTimeSlot {
  id: string            // generated as "{startTime}-{endTime}"
  time: string          // same as startTime (e.g. "09:00")
  endTime: string
  isAvailable: boolean  // status === 'AVAILABLE'
}

// ── Booking confirmation ──────────────────────────────────────────────────────

/** Flat confirmation shape used by SuccessCard */
export interface BookingConfirmation {
  id: string
  appointmentId: string
  bookingReference?: string
  clinicName: string
  doctorName: string
  serviceName: string
  date: string
  time: string
  patientName: string
  patientEmail?: string
  patientMobile?: string
  status: 'confirmed' | 'pending'
  createdAt?: string
}

// ── Legacy ────────────────────────────────────────────────────────────────────

export interface BookingData {
  clinicId: string
  doctorId: string
  serviceId: string
  date: string
  slotId: string
  patientName: string
  patientEmail: string
  patientMobile: string
  notes?: string
}
