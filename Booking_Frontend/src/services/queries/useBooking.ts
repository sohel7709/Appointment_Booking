import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type {
  BookingClinic,
  BookingDoctor,
  BookingService,
  BookingTimeSlot,
  BackendTimeSlot,
  BookingConfirmation,
  ApiResponse,
} from '@/types'
import { publicApiClient, API_ENDPOINTS } from '@/services/api'

// ── Request payload ─────────────────────────────────────────────────────────

export interface PublicBookingPayload {
  clinicSlug: string
  doctorId: string
  serviceId?: string        // optional — patient may skip service selection
  patientName: string
  mobile: string
  appointmentDate: string   // "YYYY-MM-DD"
  slot: string              // "HH:mm" start time — backend regex: ^([01]\d|2[0-3]):([0-5]\d)$
  remarks?: string          // optional notes / chief complaint
}

/**
 * Sanitize mobile number to match backend constraint: ^[+]?[0-9]{7,15}$
 * Strips spaces, hyphens, parentheses, dots — keeps leading +
 */
function sanitizeMobile(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.slice(1).replace(/[^0-9]/g, '')
  }
  return trimmed.replace(/[^0-9]/g, '')
}

// ── Raw backend booking response ────────────────────────────────────────────

interface BackendBookingResponse {
  clinicId?: string
  clinicSlug?: string
  notificationTriggered?: boolean
  appointment?: {
    id?: string
    bookingReference?: string
    patientName?: string
    patientMobile?: string
    doctorName?: string
    serviceName?: string
    appointmentDate?: string
    startTime?: string
    status?: string
    clinicName?: string
  }
  // Legacy flat shape (some backends return directly)
  id?: string
  appointmentId?: string
  clinicName?: string
  doctorName?: string
  serviceName?: string
  date?: string
  time?: string
  patientName?: string
  patientMobile?: string
  status?: string
}

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Map backend TimeSlotResponse → frontend BookingTimeSlot */
function mapSlot(s: BackendTimeSlot): BookingTimeSlot {
  const time = typeof s.startTime === 'string' ? s.startTime : String(s.startTime)
  const end = typeof s.endTime === 'string' ? s.endTime : String(s.endTime)
  return {
    id: `${time}-${end}`,
    time,
    endTime: end,
    isAvailable: s.status === 'AVAILABLE',
  }
}

/** Normalise doctor so both `specialization` and `specialist` are populated */
function mapDoctor(d: BookingDoctor): BookingDoctor {
  return {
    ...d,
    specialist: d.specialization || d.specialist,
  }
}

/** Flatten nested backend booking response → BookingConfirmation */
function mapBookingResponse(raw: BackendBookingResponse, clinicName?: string): BookingConfirmation {
  // Nested shape: { appointment: { id, doctorName, ... }, clinicSlug }
  if (raw.appointment) {
    const apt = raw.appointment
    return {
      id: apt.id || raw.clinicId || '',
      appointmentId: apt.id || '',
      bookingReference: apt.bookingReference || undefined,
      clinicName: apt.clinicName || clinicName || '',
      doctorName: apt.doctorName || '',
      serviceName: apt.serviceName || '',
      date: apt.appointmentDate || '',
      time: typeof apt.startTime === 'string' ? apt.startTime : String(apt.startTime ?? ''),
      patientName: apt.patientName || '',
      patientMobile: apt.patientMobile || '',
      status: (apt.status?.toLowerCase() === 'confirmed' ? 'confirmed' : 'pending') as 'confirmed' | 'pending',
    }
  }
  // Flat legacy shape
  return {
    id: raw.id || raw.appointmentId || '',
    appointmentId: raw.appointmentId || raw.id || '',
    clinicName: raw.clinicName || clinicName || '',
    doctorName: raw.doctorName || '',
    serviceName: raw.serviceName || '',
    date: raw.date || '',
    time: raw.time || '',
    patientName: raw.patientName || '',
    patientMobile: raw.patientMobile || '',
    status: (raw.status?.toLowerCase() === 'confirmed' ? 'confirmed' : 'pending') as 'confirmed' | 'pending',
  }
}

// ── API calls ────────────────────────────────────────────────────────────────

/**
 * GET /public/clinics/{slug}
 * Returns clinic with embedded doctors, services, and working hours.
 */
const getClinicBySlug = async (slug: string): Promise<BookingClinic> => {
  const response = await publicApiClient.get<ApiResponse<BookingClinic>>(
    API_ENDPOINTS.PUBLIC.CLINIC_BY_SLUG(slug)
  )
  const clinic = response.data.data
  // Normalise doctors
  if (clinic.doctors) {
    clinic.doctors = clinic.doctors.map(mapDoctor)
  }
  // Normalise workingHours → legacy WorkingHours[] shape expected by ClinicHeader
  const rawWh = clinic.workingHours as any
  if (rawWh?.days && !Array.isArray(rawWh)) {
    // backend shape: { days: [{ dayOfWeek: "MONDAY", ... }] }
    // ClinicHeader expects workingHours to have a days[] array — keep as-is
  }
  return clinic
}

/**
 * GET /public/clinics/{slug}/services (optional separate fetch)
 */
const getClinicServices = async (slug: string): Promise<BookingService[]> => {
  const response = await publicApiClient.get<ApiResponse<BookingService[]>>(
    API_ENDPOINTS.PUBLIC.CLINIC_SERVICES(slug)
  )
  return response.data.data
}

/**
 * GET /public/clinics/{slug}/slots?doctorId={doctorId}&date={date}
 */
const getTimeSlots = async (params: {
  clinicSlug: string
  doctorId: string
  date: string
}): Promise<BookingTimeSlot[]> => {
  const response = await publicApiClient.get<ApiResponse<BackendTimeSlot[]>>(
    API_ENDPOINTS.PUBLIC.CLINIC_SLOTS(params.clinicSlug),
    { params: { doctorId: params.doctorId, date: params.date } }
  )
  return (response.data.data ?? []).map(mapSlot)
}

/**
 * POST /public/appointments
 * Backend constraint: mobile must match ^[+]?[0-9]{7,15}$ — sanitize before sending.
 */
const createBooking = async (
  data: PublicBookingPayload & { _clinicName?: string }
): Promise<BookingConfirmation> => {
  const { _clinicName, ...raw } = data
  const payload = {
    ...raw,
    mobile: sanitizeMobile(raw.mobile),   // strip spaces/hyphens/parens
  }
  const response = await publicApiClient.post<ApiResponse<BackendBookingResponse>>(
    API_ENDPOINTS.PUBLIC.APPOINTMENTS,
    payload
  )
  return mapBookingResponse(response.data.data, _clinicName)
}

// ── Hooks ────────────────────────────────────────────────────────────────────

export function useClinicBySlug(slug: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.CLINIC, 'public', slug],
    queryFn: () => getClinicBySlug(slug),
    enabled: !!slug,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

/** Doctors are embedded in the clinic response — this hook extracts them */
export function useClinicDoctors(clinicId: string) {
  // No-op: doctors now come from useClinicBySlug → clinic.doctors
  // Kept for backward compatibility with any existing usage
  return useQuery({
    queryKey: ['clinic-doctors-noop', clinicId],
    queryFn: async () => [] as BookingDoctor[],
    enabled: false,
  })
}

/** Services embedded in the clinic response or via separate endpoint */
export function useDoctorServices(clinicSlug: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.SERVICES, 'public', clinicSlug],
    queryFn: () => getClinicServices(clinicSlug),
    enabled: !!clinicSlug,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

export function useTimeSlots(clinicSlug: string, doctorId: string, date: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.TIME_SLOTS, clinicSlug, doctorId, date],
    queryFn: () => getTimeSlots({ clinicSlug, doctorId, date }),
    enabled: !!clinicSlug && !!doctorId && !!date,
    retry: false,
  })
}

export function useCreateBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.TIME_SLOTS })
    },
  })
}
