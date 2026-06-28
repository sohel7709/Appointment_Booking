import { useState, type ChangeEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import {
  useClinicBySlug,
  useTimeSlots,
  useCreateBooking,
} from '@/services/queries/useBooking'
import { toast } from 'sonner'
import { cn } from '@/utils'
import {
  ChevronLeft,
  AlertTriangle,
  Stethoscope,
  User,
  CalendarDays,
  Clock,
  ClipboardList,
  CheckCircle2,
  RefreshCw,
  DollarSign,
} from 'lucide-react'
import type { BookingDoctor, BookingService, BookingTimeSlot } from '@/types'
import {
  ClinicHeader,
  DoctorSelector,
  DatePicker,
  SlotGrid,
  PatientForm,
  BookingSummary,
} from './components/booking'
import type { PatientFormData } from './components/booking'

const patientSchema = z.object({
  patientName: z.string().min(2, 'Full name is required').max(100),
  // Backend accepts: ^[+]?[0-9]{7,15}$ — we sanitize before sending,
  // so allow common formats here (spaces/hyphens stripped automatically)
  mobile: z
    .string()
    .min(7, 'Mobile number must be at least 7 digits')
    .max(20, 'Mobile number too long')
    .refine(
      (v) => /^[+]?[0-9]{7,15}$/.test(v.trim().replace(/[\s\-()\\.]/g, '') || ''),
      'Enter a valid mobile number (7–15 digits)'
    ),
  notes: z.string().max(1000).optional(),
})

type BookingStep = 'doctor' | 'service' | 'date' | 'slot' | 'form'
const STEPS: BookingStep[] = ['doctor', 'service', 'date', 'slot', 'form']

const STEP_CONFIG: Record<BookingStep, { shortLabel: string; icon: typeof User }> = {
  doctor:  { shortLabel: 'Doctor',   icon: User },
  service: { shortLabel: 'Service',  icon: Stethoscope },
  date:    { shortLabel: 'Date',     icon: CalendarDays },
  slot:    { shortLabel: 'Time',     icon: Clock },
  form:    { shortLabel: 'Details',  icon: ClipboardList },
}

/* ── small helpers ────────────────────────────────────────────── */

function ServiceCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-4 animate-pulse space-y-3">
      <div className="flex justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/4 rounded-lg bg-muted" />
          <div className="h-3 w-1/2 rounded-lg bg-muted" />
        </div>
        <div className="space-y-1">
          <div className="h-6 w-16 rounded-lg bg-muted ml-auto" />
        </div>
      </div>
    </div>
  )
}

function StepHeader({
  icon,
  title,
  subtitle,
  gradient,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  gradient: string
}) {
  return (
    <div className="flex items-center gap-3 animate-in-up">
      <div className={cn(
        'flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm bg-gradient-to-br',
        gradient
      )}>
        {icon}
      </div>
      <div className="min-w-0">
        <h2 className="text-lg sm:text-xl font-bold text-foreground leading-tight">{title}</h2>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 line-clamp-1">{subtitle}</p>
      </div>
    </div>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors min-h-[44px] pr-3"
    >
      <ChevronLeft className="h-4 w-4" />
      Back
    </button>
  )
}

function ServiceCard({
  service,
  isSelected,
  onSelect,
  index,
}: {
  service: BookingService
  isSelected: boolean
  onSelect: (s: BookingService) => void
  index: number
}) {
  return (
    <button
      onClick={() => onSelect(service)}
      className={cn(
        'group w-full rounded-2xl border bg-card p-4 text-left transition-all duration-200',
        'hover:-translate-y-0.5 hover:shadow-md animate-in-up active:scale-[0.99]',
        isSelected ? 'border-primary ring-2 ring-primary/20 shadow-brand' : 'border-border/60 hover:border-primary/40'
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {isSelected && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
            <p className="font-bold text-foreground group-hover:text-primary transition-colors truncate">
              {service.name}
            </p>
          </div>
          {service.description && (
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground line-clamp-2">{service.description}</p>
          )}
          {service.duration && (
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              <Clock className="h-3 w-3" />
              {service.duration} min
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="flex items-center gap-0.5 text-primary">
            <DollarSign className="h-4 w-4" />
            <span className="text-lg sm:text-xl font-bold">{service.price}</span>
          </div>
          <p className="text-[10px] text-muted-foreground">per session</p>
        </div>
      </div>
    </button>
  )
}

/* ── Main page ───────────────────────────────────────────────── */

export default function ClinicBookingPage() {
  const { clinicSlug } = useParams<{ clinicSlug: string }>()
  const navigate = useNavigate()

  const [step, setStep] = useState<BookingStep>('doctor')
  const [selectedDoctor, setSelectedDoctor] = useState<BookingDoctor | null>(null)
  const [selectedService, setSelectedService] = useState<BookingService | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState<BookingTimeSlot | null>(null)
  const [formData, setFormData] = useState<PatientFormData>({ patientName: '', mobile: '', notes: '' })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const today = new Date()
  const [calendarYear, setCalendarYear] = useState(today.getFullYear())
  const [calendarMonth, setCalendarMonth] = useState(today.getMonth())

  const { data: clinic, isLoading: loadingClinic, isError: clinicError } = useClinicBySlug(clinicSlug!)

  const doctors       = clinic?.doctors  ?? []
  const loadingDoctors  = loadingClinic
  const services      = clinic?.services ?? []
  const loadingServices = loadingClinic

  const { data: slots, isLoading: loadingSlots } = useTimeSlots(
    clinicSlug || '',
    selectedDoctor?.id || '',
    selectedDate
  )
  const createBooking = useCreateBooking()

  const stepIndex = STEPS.indexOf(step)
  const isPrevMonthDisabled =
    calendarYear === today.getFullYear() && calendarMonth === today.getMonth()

  /* handlers */
  const handlePrevMonth = () => {
    if (isPrevMonthDisabled) return
    if (calendarMonth === 0) { setCalendarMonth(11); setCalendarYear(y => y - 1) }
    else setCalendarMonth(m => m - 1)
  }
  const handleNextMonth = () => {
    if (calendarMonth === 11) { setCalendarMonth(0); setCalendarYear(y => y + 1) }
    else setCalendarMonth(m => m + 1)
  }

  const handleSelectDoctor = (doctor: BookingDoctor) => {
    setSelectedDoctor(doctor)
    setSelectedService(null); setSelectedDate(''); setSelectedSlot(null)
    setStep('service')
  }
  const handleSelectService = (service: BookingService) => {
    setSelectedService(service)
    setSelectedDate(''); setSelectedSlot(null)
    setStep('date')
  }
  const handleSkipService = () => {
    setSelectedService(null); setSelectedDate(''); setSelectedSlot(null)
    setStep('date')
  }
  const handleSelectDate = (date: string) => { setSelectedDate(date); setSelectedSlot(null); setStep('slot') }
  const handleSelectSlot = (slot: BookingTimeSlot) => {
    if (!slot.isAvailable) return
    setSelectedSlot(slot); setStep('form')
  }
  const handleFormChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (formErrors[name]) setFormErrors(prev => ({ ...prev, [name]: '' }))
  }
  const handleSubmitBooking = async () => {
    if (!clinic || !selectedDoctor || !selectedDate || !selectedSlot) return
    try { patientSchema.parse(formData) } catch (err) {
      if (err instanceof z.ZodError) {
        const errs: Record<string, string> = {}
        err.errors.forEach(e => { if (e.path[0]) errs[e.path[0] as string] = e.message })
        setFormErrors(errs)
      }
      return
    }
    try {
      const result = await createBooking.mutateAsync({
        clinicSlug: clinicSlug!,
        doctorId: selectedDoctor.id,
        serviceId: selectedService?.id,
        patientName: formData.patientName,
        mobile: formData.mobile,
        appointmentDate: selectedDate,
        slot: selectedSlot.time,
        remarks: formData.notes || undefined,   // map notes → remarks
        _clinicName: clinic.name,
      })
      navigate(`/${clinicSlug}/success`, { state: { booking: result } })
    } catch (err: any) {
      // Extract the real validation/error message from the backend 400 response
      const apiData = err?.response?.data
      let description = 'Please try again or contact the clinic.'
      if (apiData?.errors && typeof apiData.errors === 'object') {
        // Validation field errors — show the first one
        const firstErr = Object.values(apiData.errors as Record<string, string>)[0]
        if (firstErr) description = firstErr
      } else if (apiData?.message && apiData.message !== 'Validation failed') {
        description = apiData.message
      } else if (err?.message) {
        description = err.message
      }
      toast.error('Booking failed', { description })
    }
  }

  /* ── loading skeleton ── */
  if (loadingClinic) {
    return (
      <div className="min-h-screen bg-muted/30">
        <div className="h-36 sm:h-48 bg-gradient-to-br from-indigo-600 to-violet-700 animate-pulse" />
        <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
          <div className="h-10 w-full rounded-2xl bg-muted animate-pulse" />
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" style={{ animationDelay: `${i * 80}ms` }} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  /* ── not found ── */
  if (clinicError || !clinic) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-sm text-center animate-in-up space-y-4">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl icon-gradient-red shadow-lg">
            <AlertTriangle className="h-10 w-10 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Clinic Not Found</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              The clinic link may be incorrect or no longer active.
            </p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-medium hover:bg-accent transition-all"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      </div>
    )
  }

  /* ── page ── */
  return (
    <div className="min-h-screen bg-gradient-to-b from-muted/30 to-background">
      <ClinicHeader clinic={clinic} />

      {/* ── Sticky progress bar ── */}
      <div className="sticky top-0 z-20 border-b border-border/40 bg-background/95 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 py-2.5 sm:py-3">

          {/* Desktop stepper: sm+ */}
          <div className="hidden sm:flex items-center">
            {STEPS.map((s, idx) => {
              const cfg = STEP_CONFIG[s]
              const StepIcon = cfg.icon
              const isActive = step === s
              const isDone = stepIndex > idx
              return (
                <div key={s} className="flex flex-1 items-center min-w-0">
                  <button
                    disabled={!isDone}
                    onClick={() => isDone && setStep(s)}
                    className={cn('group flex flex-col items-center gap-1 min-w-0', isDone && 'cursor-pointer hover:opacity-80')}
                  >
                    <div className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all duration-300',
                      isActive  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-brand scale-110'
                      : isDone  ? 'bg-success text-white'
                                : 'bg-muted text-muted-foreground'
                    )}>
                      {isDone ? <CheckCircle2 className="h-4 w-4" /> : <StepIcon className="h-3.5 w-3.5" />}
                    </div>
                    <span className={cn(
                      'text-[10px] font-semibold',
                      isActive ? 'text-primary' : isDone ? 'text-success' : 'text-muted-foreground'
                    )}>
                      {cfg.shortLabel}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div className="mx-1.5 flex-1 h-0.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-success transition-all duration-500"
                           style={{ width: isDone ? '100%' : '0%' }} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Mobile dot stepper */}
          <div className="flex sm:hidden items-center justify-between px-2">
            <span className="text-xs font-semibold text-muted-foreground">
              Step {stepIndex + 1} of {STEPS.length}
            </span>
            <div className="flex items-center gap-1.5">
              {STEPS.map((s, idx) => {
                const isActive = step === s
                const isDone = stepIndex > idx
                return (
                  <button
                    key={s}
                    disabled={!isDone}
                    onClick={() => isDone && setStep(s)}
                    className={cn(
                      'rounded-full transition-all duration-300',
                      isDone   ? 'h-2 w-5 bg-success'
                      : isActive ? 'h-2.5 w-8 bg-gradient-to-r from-indigo-500 to-violet-600'
                                 : 'h-2 w-2 bg-muted-foreground/30'
                    )}
                  />
                )
              })}
            </div>
            <span className="text-xs font-bold text-primary">{STEP_CONFIG[step].shortLabel}</span>
          </div>
        </div>
      </div>

      {/* ── Step content ── */}
      <div key={step} className="mx-auto max-w-5xl px-4 py-5 sm:py-6 animate-in-up">

        {/* DOCTOR */}
        {step === 'doctor' && (
          <div className="space-y-4">
            <StepHeader
              icon={<User className="h-5 w-5 text-white" />}
              title="Choose Your Doctor"
              subtitle="Select a doctor to see available slots"
              gradient="from-indigo-500 to-violet-600"
            />
            <DoctorSelector
              doctors={doctors}
              isLoading={loadingDoctors}
              selectedDoctor={selectedDoctor}
              onSelect={handleSelectDoctor}
            />
          </div>
        )}

        {/* SERVICE */}
        {step === 'service' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <BackButton onClick={() => setStep('doctor')} />
              <button
                onClick={handleSkipService}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors min-h-[44px] pl-3"
              >
                Skip
                <ChevronLeft className="h-4 w-4 rotate-180" />
              </button>
            </div>
            <StepHeader
              icon={<Stethoscope className="h-5 w-5 text-white" />}
              title="Select a Service"
              subtitle={selectedDoctor ? `Services by ${selectedDoctor.name}` : 'Choose the service you need'}
              gradient="from-sky-500 to-blue-600"
            />
            {loadingServices ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <ServiceCardSkeleton key={i} />)}</div>
            ) : !services?.length ? (
              <div className="rounded-2xl border border-border/60 bg-card p-8 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                  <Stethoscope className="h-7 w-7 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-semibold">No Services Listed</p>
                  <p className="mt-1 text-sm text-muted-foreground">You can still book a general appointment.</p>
                </div>
                <button
                  onClick={handleSkipService}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white hover:shadow-brand transition-all"
                >
                  Continue anyway
                  <ChevronLeft className="h-4 w-4 rotate-180" />
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {services.map((service, i) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    isSelected={selectedService?.id === service.id}
                    onSelect={handleSelectService}
                    index={i}
                  />
                ))}
                <button
                  onClick={handleSkipService}
                  className="w-full rounded-2xl border border-dashed border-border/60 py-3.5 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary transition-all min-h-[44px]"
                >
                  Skip — book general appointment
                </button>
              </div>
            )}
          </div>
        )}

        {/* DATE */}
        {step === 'date' && (
          <div className="space-y-4">
            <BackButton onClick={() => setStep('service')} />
            <StepHeader
              icon={<CalendarDays className="h-5 w-5 text-white" />}
              title="Pick a Date"
              subtitle="Choose a date to see available time slots"
              gradient="from-amber-500 to-orange-500"
            />
            <DatePicker
              selectedDate={selectedDate}
              calendarYear={calendarYear}
              calendarMonth={calendarMonth}
              onSelectDate={handleSelectDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              isPrevDisabled={isPrevMonthDisabled}
            />
          </div>
        )}

        {/* SLOT */}
        {step === 'slot' && (
          <div className="space-y-4">
            <BackButton onClick={() => setStep('date')} />
            <StepHeader
              icon={<Clock className="h-5 w-5 text-white" />}
              title="Select a Time"
              subtitle={
                selectedDate
                  ? new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
                      weekday: 'long', month: 'long', day: 'numeric',
                    })
                  : 'Choose an available time slot'
              }
              gradient="from-emerald-500 to-teal-600"
            />
            <SlotGrid
              slots={slots}
              isLoading={loadingSlots}
              selectedSlot={selectedSlot}
              onSelectSlot={handleSelectSlot}
            />
          </div>
        )}

        {/* FORM */}
        {step === 'form' && (
          <div className="space-y-4">
            <BackButton onClick={() => setStep('slot')} />
            <StepHeader
              icon={<ClipboardList className="h-5 w-5 text-white" />}
              title="Your Details"
              subtitle="Confirm your information to book"
              gradient="from-violet-500 to-purple-600"
            />

            {/* Mobile: form first, summary below. Desktop: side by side. */}
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-5">
              <div className="lg:col-span-3 lg:order-2">
                <div className="rounded-2xl border border-border/60 bg-card p-4 sm:p-6 shadow-sm">
                  <h3 className="text-sm font-semibold mb-4 flex items-center gap-2 text-foreground">
                    <User className="h-4 w-4 text-primary" />
                    Patient Information
                  </h3>
                  <PatientForm
                    data={formData}
                    errors={formErrors}
                    isSubmitting={createBooking.isPending}
                    onChange={handleFormChange}
                    onSubmit={handleSubmitBooking}
                  />
                </div>
              </div>
              <div className="lg:col-span-2 lg:order-1 lg:sticky lg:top-24 lg:self-start">
                <BookingSummary
                  doctor={selectedDoctor}
                  service={selectedService}
                  date={selectedDate}
                  slot={selectedSlot}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="mt-8 sm:mt-12 border-t border-border/40 bg-muted/20 py-4 text-center text-xs text-muted-foreground">
        <div className="flex items-center justify-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-lg bg-brand-gradient">
            <Stethoscope className="h-3 w-3 text-white" />
          </div>
          <span className="font-medium text-foreground">Powered by ClinicFlow</span>
          <span className="hidden sm:inline text-muted-foreground/50">·</span>
          <span className="hidden sm:inline">Secure, no account needed</span>
        </div>
      </footer>
    </div>
  )
}
