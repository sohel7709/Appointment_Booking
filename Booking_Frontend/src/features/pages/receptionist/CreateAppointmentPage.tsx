import { useState, useRef, useEffect, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateAppointment } from '@/services/queries/useAppointments'
import { useCreatePatient, usePatients } from '@/services/queries/usePatients'
import { useDoctors } from '@/services/queries/useDoctors'
import { useServices } from '@/services/queries/useServices'
import { useAuthStore } from '@/store'
import { ROUTES } from '@/constants'
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/ui'
import { Skeleton } from '@/components/feedback'
import { to12HourTime } from '@/utils/date'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Search,
  Phone,
  Plus,
  Check,
  CheckCircle2,
  Loader2,
  UserPlus,
  Mail,
  Cake,
  Users,
  X,
} from 'lucide-react'
import type { Patient } from '@/types'

type Step = 'patient-lookup' | 'appointment-form'

export default function CreateAppointmentPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [step, setStep] = useState<Step>('patient-lookup')

  // ---- Patient lookup state ----
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Proper debounce via useEffect
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
    }, 400)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [searchQuery])

  // Only search when >= 2 chars
  const shouldSearch = debouncedSearch.length >= 2

  // ---- Inline create patient form state ----
  const [inlineFormOpen, setInlineFormOpen] = useState(false)
  const [newPatient, setNewPatient] = useState({
    name: '',
    mobile: searchQuery,
    email: '',
    gender: '' as string,
    dob: '',
    notes: '',
  })

  // When searchQuery changes and is non-empty, pre-fill the mobile field
  useEffect(() => {
    if (searchQuery) {
      setNewPatient((prev) => ({ ...prev, mobile: searchQuery }))
    }
  }, [searchQuery])

  // ---- Appointment form state ----
  const [appointmentForm, setAppointmentForm] = useState({
    doctorId: '',
    serviceId: '',
    date: '',
    startTime: '',
    endTime: '',
    appointmentType: 'WALK_IN' as 'WALK_IN' | 'ONLINE_BOOKING' | 'PHONE_BOOKING' | 'EMERGENCY',
    remarks: '',
  })

  // ---- API hooks ----
  const { data: patientResults, isLoading: patientsLoading } = usePatients(
    shouldSearch ? { search: debouncedSearch, limit: 10 } : { limit: 0 },
  )
  const { data: doctorsData } = useDoctors({ clinicId: user?.clinicId })
  const { data: servicesData } = useServices({ isActive: true })
  const createPatient = useCreatePatient()
  const createAppointment = useCreateAppointment()

  const doctors = doctorsData?.data || []
  const services = servicesData?.data || []
  const matchedPatients = shouldSearch ? (patientResults?.data || []) : []

  // ---- Handlers ----
  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
    if (inlineFormOpen) setInlineFormOpen(false)
  }

  const handleSelectPatient = (patient: Patient) => {
    setSelectedPatient(patient)
    setStep('appointment-form')
  }

  const handleOpenCreateForm = () => {
    setInlineFormOpen(true)
    setNewPatient((prev) => ({ ...prev, mobile: searchQuery || prev.mobile }))
  }

  const handleSubmitNewPatient = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!newPatient.name.trim()) {
      toast.error('Patient name is required')
      return
    }
    if (!newPatient.mobile.trim()) {
      toast.error('Mobile number is required')
      return
    }
    try {
      const created = await createPatient.mutateAsync({
        clinicId: user?.clinicId || '',
        name: newPatient.name.trim(),
        mobile: newPatient.mobile.trim(),
        email: newPatient.email.trim() || undefined,
        gender: (newPatient.gender as 'male' | 'female' | 'other') || undefined,
        dob: newPatient.dob || undefined,
        notes: newPatient.notes.trim() || undefined,
      })
      setSelectedPatient(created)
      toast.success('Patient created successfully')
      setStep('appointment-form')
    } catch {
      toast.error('Failed to create patient')
    }
  }

  const handleSubmitAppointment = async () => {
    if (!selectedPatient) return
    if (
      !appointmentForm.doctorId ||
      !appointmentForm.date ||
      !appointmentForm.startTime ||
      !appointmentForm.endTime
    ) {
      toast.error('Please fill in all required appointment fields')
      return
    }
    try {
      await createAppointment.mutateAsync({
        patientId: selectedPatient.id,
        doctorId: appointmentForm.doctorId,
        serviceId: appointmentForm.serviceId || undefined,
        date: appointmentForm.date,
        startTime: appointmentForm.startTime,
        endTime: appointmentForm.endTime,
        appointmentType: appointmentForm.appointmentType,
        remarks: appointmentForm.remarks || undefined,
      })
      toast.success('Appointment created successfully')
      navigate(ROUTES.APPOINTMENTS)
    } catch {
      toast.error('Failed to create appointment')
    }
  }

  const handleAppointmentChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setAppointmentForm((prev) => {
      const updated = { ...prev, [name]: value }
      if (name === 'startTime' && value) {
        const [h, m] = value.split(':').map(Number)
        const endDate = new Date(0, 0, 0, h, m + 15)
        updated.endTime = `${String(endDate.getHours()).padStart(2, '0')}:${String(
          endDate.getMinutes()
        ).padStart(2, '0')}`
      }
      return updated
    })
  }

  const handleNewPatientChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setNewPatient((prev) => ({ ...prev, [name]: value }))
  }

  const goBack = () => {
    if (step === 'appointment-form') {
      setSelectedPatient(null)
      setAppointmentForm({
        doctorId: '',
        serviceId: '',
        date: '',
        startTime: '',
        endTime: '',
        appointmentType: 'WALK_IN',
        remarks: '',
      })
      setStep('patient-lookup')
    } else {
      navigate(ROUTES.APPOINTMENTS)
    }
  }

  // Initials helper
  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 rounded-xl" onClick={goBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight">Create Appointment</h2>
          <p className="text-sm text-muted-foreground truncate">
            {step === 'patient-lookup' && 'Search for an existing patient or create a new one'}
            {step === 'appointment-form' && 'Fill in appointment details'}
          </p>
        </div>
      </div>

      {/* ================================================================ */}
      {/* Step 1: Patient Lookup                                           */}
      {/* ================================================================ */}
      {step === 'patient-lookup' && (
        <Card className="rounded-2xl border border-border/60 bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Find Patient
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search input — full-width, h-12 */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or mobile (min 2 chars)..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-9 pr-9 rounded-xl focus:ring-primary/15 h-12 w-full"
                autoFocus
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('')
                    setDebouncedSearch('')
                    setInlineFormOpen(false)
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Prompt: < 2 chars typed */}
            {!shouldSearch && !inlineFormOpen && debouncedSearch.length > 0 && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-muted/30 py-6 text-sm text-muted-foreground">
                <Search className="h-4 w-4" />
                Type at least 2 characters to search patients
              </div>
            )}

            {/* Default empty state when nothing typed at all */}
            {!searchQuery && !inlineFormOpen && (
              <div className="rounded-xl border border-dashed p-6 text-center">
                <Users className="mx-auto h-10 w-10 text-muted-foreground" />
                <p className="mt-2 font-medium">Create a walk-in or phone booking</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Search for an existing patient by name or mobile, or create a new one
                </p>
                <Button onClick={handleOpenCreateForm} className="mt-4 h-11 rounded-xl" variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Patient
                </Button>
              </div>
            )}

            {/* Search results panel — only when shouldSearch */}
            {shouldSearch && !inlineFormOpen && (
              <div>
                {patientsLoading ? (
                  <div className="rounded-2xl border border-border/60 bg-card p-2 space-y-1">
                    <Skeleton className="h-14 w-full rounded-xl" />
                    <Skeleton className="h-14 w-full rounded-xl" />
                  </div>
                ) : matchedPatients.length > 0 ? (
                  <div className="rounded-2xl border border-border/60 bg-card shadow-md p-2 space-y-1 max-h-64 overflow-y-auto">
                    {matchedPatients.map((patient) => (
                      <div
                        key={patient.id}
                        onClick={() => handleSelectPatient(patient)}
                        className="rounded-xl border border-transparent p-4 flex items-center gap-3 cursor-pointer hover:border-primary/30 hover:bg-accent/40 transition-all group"
                      >
                        {/* Avatar */}
                        <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
                          {getInitials(patient.name)}
                        </div>
                        {/* Details */}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm truncate">{patient.name}</p>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3 shrink-0" />
                            {patient.mobile}
                            {patient.email && (
                              <>
                                <span className="mx-1">·</span>
                                <Mail className="h-3 w-3 shrink-0" />
                                <span className="truncate hidden sm:inline">{patient.email}</span>
                              </>
                            )}
                          </p>
                        </div>
                        <Check className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </div>
                    ))}

                    {/* Link to create new */}
                    <div className="pt-1 pb-0.5 text-center">
                      <button
                        onClick={handleOpenCreateForm}
                        className="text-xs text-primary underline underline-offset-2 hover:text-primary/80"
                      >
                        Not the right patient? Create a new one
                      </button>
                    </div>
                  </div>
                ) : (
                  /* No results */
                  <div className="rounded-2xl border border-dashed p-6 text-center">
                    <UserPlus className="mx-auto h-10 w-10 text-muted-foreground" />
                    <p className="mt-2 font-medium">No patient found</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      No patient matches "{debouncedSearch}". Create a new patient record.
                    </p>
                    <Button onClick={handleOpenCreateForm} className="mt-4 h-11 rounded-xl">
                      <Plus className="mr-2 h-4 w-4" />
                      Create New Patient
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Inline Create Patient Form */}
            {inlineFormOpen && (
              <div className="rounded-2xl border border-primary/30 bg-muted/30 p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-base font-semibold">
                    <UserPlus className="h-5 w-5 text-primary" />
                    New Patient Registration
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setInlineFormOpen(false)}
                  >
                    <X className="mr-1 h-4 w-4" />
                    Cancel
                  </Button>
                </div>

                <form onSubmit={handleSubmitNewPatient} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">
                        Full Name <span className="text-destructive">*</span>
                      </label>
                      <Input
                        name="name"
                        value={newPatient.name}
                        onChange={handleNewPatientChange}
                        placeholder="Enter full name"
                        className="rounded-xl focus:ring-primary/15 h-11"
                        autoFocus
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">
                        Mobile <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          name="mobile"
                          type="tel"
                          value={newPatient.mobile}
                          onChange={handleNewPatientChange}
                          placeholder="9876543210"
                          className="pl-9 rounded-xl focus:ring-primary/15 h-11"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Email (Optional)</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        name="email"
                        type="email"
                        value={newPatient.email}
                        onChange={handleNewPatientChange}
                        placeholder="patient@example.com"
                        className="pl-9 rounded-xl focus:ring-primary/15 h-11"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Gender</label>
                      <select
                        name="gender"
                        value={newPatient.gender}
                        onChange={handleNewPatientChange}
                        className="w-full h-11 rounded-xl border border-border/70 bg-background px-3 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                      >
                        <option value="">Select gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Date of Birth</label>
                      <div className="relative">
                        <Cake className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          name="dob"
                          type="date"
                          value={newPatient.dob}
                          onChange={handleNewPatientChange}
                          className="pl-9 rounded-xl focus:ring-primary/15 h-11"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Notes (Optional)</label>
                    <textarea
                      name="notes"
                      value={newPatient.notes}
                      onChange={handleNewPatientChange}
                      className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                      rows={2}
                      placeholder="Any additional notes..."
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={createPatient.isPending}
                      className="flex-1 h-12 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0"
                      size="lg"
                    >
                      {createPatient.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Patient...
                        </>
                      ) : (
                        <>
                          <Check className="mr-2 h-4 w-4" />
                          Save Patient & Continue
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 rounded-xl"
                      onClick={() => setInlineFormOpen(false)}
                      disabled={createPatient.isPending}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ================================================================ */}
      {/* Step 2: Appointment Form                                         */}
      {/* ================================================================ */}
      {step === 'appointment-form' && selectedPatient && (
        <Card className="rounded-2xl border border-border/60 bg-card">
          <CardHeader>
            <CardTitle>Appointment Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Selected Patient Card */}
            <div className="relative rounded-2xl border-2 border-success/40 bg-success/5 p-4">
              <div className="absolute right-3 top-3">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
                  {getInitials(selectedPatient.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{selectedPatient.name}</p>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Phone className="h-3 w-3 shrink-0" />
                    {selectedPatient.mobile}
                    {selectedPatient.gender && (
                      <>
                        <span className="mx-1.5">·</span>
                        <span>
                          {selectedPatient.gender.charAt(0).toUpperCase() +
                            selectedPatient.gender.slice(1)}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <button
                  className="shrink-0 text-xs text-primary underline underline-offset-2 hover:text-primary/80 pr-6"
                  onClick={() => {
                    setSelectedPatient(null)
                    setStep('patient-lookup')
                  }}
                >
                  Change
                </button>
              </div>
            </div>

            {/* Doctor Selection — full-width, h-11 */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Doctor <span className="text-destructive">*</span>
              </label>
              <select
                name="doctorId"
                value={appointmentForm.doctorId}
                onChange={handleAppointmentChange}
                className="w-full h-11 rounded-xl border border-border/70 bg-background px-3 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
              >
                <option value="">Select a doctor</option>
                {doctors.map((doc: any) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.firstName} {doc.lastName}
                    {doc.specialization ? ` — ${doc.specialization}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Service Selection — full-width, h-11 */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Service (Optional)</label>
              <select
                name="serviceId"
                value={appointmentForm.serviceId}
                onChange={handleAppointmentChange}
                className="w-full h-11 rounded-xl border border-border/70 bg-background px-3 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
              >
                <option value="">No service selected</option>
                {services.map((svc: any) => (
                  <option key={svc.id} value={svc.id}>
                    {svc.name} — {svc.duration}min — ₹{svc.price}
                  </option>
                ))}
              </select>
            </div>

            {/* Date + Start Time — full-width inputs, h-11 */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">
                  Date <span className="text-destructive">*</span>
                </label>
                <Input
                  name="date"
                  type="date"
                  value={appointmentForm.date}
                  onChange={handleAppointmentChange}
                  className="rounded-xl focus:ring-primary/15 h-11 w-full"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">
                  Start Time <span className="text-destructive">*</span>
                </label>
                <Input
                  name="startTime"
                  type="time"
                  value={appointmentForm.startTime}
                  onChange={handleAppointmentChange}
                  className="rounded-xl focus:ring-primary/15 h-11 w-full"
                />
              </div>
            </div>

            {appointmentForm.startTime && (
              <div className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm">
                <span className="text-muted-foreground">End Time:</span>
                <span className="font-medium">{to12HourTime(appointmentForm.endTime)}</span>
                <span className="text-xs text-muted-foreground">(auto: start + 15 min)</span>
              </div>
            )}

            {/* Appointment Type — full-width, h-11 */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Appointment Type</label>
              <select
                name="appointmentType"
                value={appointmentForm.appointmentType}
                onChange={handleAppointmentChange}
                className="w-full h-11 rounded-xl border border-border/70 bg-background px-3 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
              >
                <option value="WALK_IN">Walk In</option>
                <option value="ONLINE_BOOKING">Online Booking</option>
                <option value="EMERGENCY">Emergency</option>
              </select>
            </div>

            {/* Remarks */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Remarks (Optional)</label>
              <textarea
                name="remarks"
                value={appointmentForm.remarks}
                onChange={handleAppointmentChange}
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                rows={3}
                placeholder="Chief complaint / notes..."
              />
            </div>

            {/* Actions — full-width submit on mobile */}
            <div className="flex flex-col gap-3 pt-4 sm:flex-row">
              <Button
                onClick={handleSubmitAppointment}
                disabled={createAppointment.isPending}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0 sm:flex-1"
                size="lg"
              >
                {createAppointment.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Appointment'
                )}
              </Button>
              <Button
                variant="outline"
                className="w-full h-12 rounded-xl sm:w-auto"
                onClick={() => {
                  setSelectedPatient(null)
                  setStep('patient-lookup')
                }}
              >
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
