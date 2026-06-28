import { useState, type ChangeEvent } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import {
  useAppointment,
  useUpdateAppointment,
  useCancelAppointment,
  useCompleteAppointment,
  useRescheduleAppointment,
} from '@/services/queries/useAppointments'
import { useClinicSettings } from '@/services/queries/useSettings'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Badge, Button, Input } from '@/components/ui'
import { to12HourTime } from '@/utils/date'
import { Skeleton } from '@/components/feedback'
import { toast } from 'sonner'
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  Building,
  FileText,
  Check,
  X,
  RotateCcw,
  AlertCircle,
  ArrowLeft,
  Loader2,
  ClipboardList,
} from 'lucide-react'
import { cn } from '@/utils'
import type { AppointmentStatus } from '@/types'

const FOLLOW_UP_OPTIONS = [
  { value: 3,  label: '3 days'  },
  { value: 7,  label: '7 days'  },
  { value: 10, label: '10 days' },
  { value: 15, label: '15 days' },
  { value: 30, label: '30 days' },
]

function getStatusBadgeVariant(status: AppointmentStatus) {
  switch (status) {
    case 'CONFIRMED':  return 'default'
    case 'COMPLETED':  return 'secondary'
    case 'CANCELLED':  return 'destructive'
    case 'NO_SHOW':    return 'outline'
    default:           return 'secondary'
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  // Reschedule form state
  const [showRescheduleForm, setShowRescheduleForm] = useState(false)
  const [rescheduleData, setRescheduleData] = useState({ date: '', startTime: '', endTime: '' })

  // Completion form state
  const [showCompleteForm, setShowCompleteForm] = useState(false)
  const [completionForm, setCompletionForm] = useState({
    diagnosis: '',
    treatment: '',
    followUpDays: 0,
    notes: '',
  })

  const { data: appointment, isLoading, error } = useAppointment(id!)
  const { data: clinicSettings } = useClinicSettings()
  const clinicName = appointment?.clinicName || clinicSettings?.name || clinicSettings?.clinicName || '—'

  const updateAppointment    = useUpdateAppointment()
  const cancelAppointment    = useCancelAppointment()
  const completeAppointment  = useCompleteAppointment()
  const rescheduleAppointment = useRescheduleAppointment()

  const handleStatusChange = async (status: AppointmentStatus) => {
    try {
      await updateAppointment.mutateAsync({ id: id!, data: { status } })
      toast.success('Appointment status updated')
    } catch {
      toast.error('Failed to update status')
    }
  }

  const handleCancel = async () => {
    try {
      await cancelAppointment.mutateAsync(id!)
      toast.success('Appointment cancelled')
    } catch {
      toast.error('Failed to cancel appointment')
    }
  }

  const handleCompleteSubmit = async () => {
    try {
      await completeAppointment.mutateAsync({
        id: id!,
        diagnosis:    completionForm.diagnosis || undefined,
        treatment:    completionForm.treatment || undefined,
        followUpDays: completionForm.followUpDays || undefined,
      })
      if (completionForm.followUpDays > 0) {
        toast.success(`Appointment completed — follow-up in ${completionForm.followUpDays} days`)
      } else {
        toast.success('Appointment marked as completed')
      }
      setShowCompleteForm(false)
      setCompletionForm({ diagnosis: '', treatment: '', followUpDays: 0, notes: '' })
    } catch {
      toast.error('Failed to complete appointment')
    }
  }

  const handleReschedule = async () => {
    if (!rescheduleData.date || !rescheduleData.startTime || !rescheduleData.endTime) {
      toast.error('Please fill in all fields')
      return
    }
    try {
      await rescheduleAppointment.mutateAsync({ id: id!, data: rescheduleData })
      toast.success('Appointment rescheduled')
      setShowRescheduleForm(false)
      setRescheduleData({ date: '', startTime: '', endTime: '' })
    } catch {
      toast.error('Failed to reschedule appointment')
    }
  }

  if (isLoading) return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  )

  if (error || !appointment) return (
    <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
      <p className="text-destructive">Failed to load appointment. Please try again.</p>
      <Button variant="link" onClick={() => navigate(ROUTES.APPOINTMENTS)} className="mt-2">
        Back to Appointments
      </Button>
    </div>
  )

  const isPending   = appointment.status === 'PENDING'
  const isConfirmed = appointment.status === 'CONFIRMED'
  const isCompleted = appointment.status === 'COMPLETED'
  const isCancelled = appointment.status === 'CANCELLED'

  return (
    <div className="space-y-6 pb-24 md:pb-0">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 animate-in-up">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0 rounded-xl"
          onClick={() => navigate(ROUTES.APPOINTMENTS)}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold leading-tight">Appointment Details</h2>
          {appointment.bookingReference ? (
            <p className="text-sm text-muted-foreground font-mono">{appointment.bookingReference}</p>
          ) : (
            <p className="text-sm text-muted-foreground">View and manage appointment</p>
          )}
        </div>
        <Badge variant={getStatusBadgeVariant(appointment.status)} className="shrink-0 text-xs">
          {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).toLowerCase()}
        </Badge>
      </div>

      {/* ── Info cards ─────────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2 animate-in-up delay-100">
        {/* Appointment info */}
        <Card className="rounded-2xl border border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5" />
              Appointment Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <InfoRow icon={Calendar} label="Date" value={formatDate(appointment.date)} />
            <InfoRow icon={Clock} label="Time" value={`${to12HourTime(appointment.startTime)} – ${to12HourTime(appointment.endTime)}`} />
            <InfoRow
              icon={Stethoscope}
              label="Type"
              value={appointment.type.replace(/_/g, ' ').charAt(0).toUpperCase() + appointment.type.replace(/_/g, ' ').slice(1).toLowerCase()}
            />
          </CardContent>
        </Card>

        {/* Patient info */}
        <Card className="rounded-2xl border border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-5 w-5" />
              Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <InfoRow icon={User}     label="Name"       value={appointment.patientName || '—'} />
            <InfoRow icon={FileText} label="Patient ID" value={appointment.patientId} mono />
          </CardContent>
        </Card>

        {/* Doctor info */}
        <Card className="rounded-2xl border border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Stethoscope className="h-5 w-5" />
              Doctor Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <InfoRow icon={Stethoscope} label="Name"      value={appointment.doctorName || '—'} />
            <InfoRow icon={FileText}    label="Doctor ID" value={appointment.doctorId}   mono />
          </CardContent>
        </Card>

        {/* Clinic info */}
        <Card className="rounded-2xl border border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building className="h-5 w-5" />
              Clinic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <InfoRow icon={Building}  label="Name"      value={clinicName} />
            <InfoRow icon={FileText}  label="Clinic ID" value={appointment.clinicId} mono />
          </CardContent>
        </Card>

        {/* Clinical details — shown after completion */}
        {(appointment.notes || appointment.diagnosis || appointment.treatment || (appointment.followUpDays != null && appointment.followUpDays > 0)) && (
          <Card className="md:col-span-2 rounded-2xl border border-border/60 bg-emerald-50/40 dark:bg-emerald-900/10 border-emerald-200/60 dark:border-emerald-800/40">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base text-emerald-700 dark:text-emerald-400">
                <ClipboardList className="h-5 w-5" />
                Clinical Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {appointment.diagnosis && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Diagnosis / Chief Complaint</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{appointment.diagnosis}</p>
                </div>
              )}
              {appointment.treatment && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Treatment Given</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{appointment.treatment}</p>
                </div>
              )}
              {appointment.followUpDays != null && appointment.followUpDays > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Follow-up</p>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-sm font-medium">
                    <Calendar className="h-3.5 w-3.5" />
                    {appointment.followUpDays} days
                  </span>
                </div>
              )}
              {appointment.notes && (
                <div className="pt-2 border-t border-border/60">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{appointment.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Actions card ───────────────────────────────────────── */}
      {!isCancelled && !isCompleted && (
        <Card className="rounded-2xl border border-border/60 animate-in-up delay-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Actions</CardTitle>
            <CardDescription>Manage this appointment</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Primary status buttons */}
            {!showCompleteForm && (
              <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-2">
                {isPending && (
                  <>
                    <Button
                      className="h-11 rounded-xl"
                      onClick={() => handleStatusChange('CONFIRMED')}
                      disabled={updateAppointment.isPending}
                    >
                      <Check className="mr-2 h-4 w-4" />
                      Confirm
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 rounded-xl"
                      onClick={() => handleStatusChange('NO_SHOW')}
                      disabled={updateAppointment.isPending}
                    >
                      <AlertCircle className="mr-2 h-4 w-4" />
                      No Show
                    </Button>
                  </>
                )}
                {isConfirmed && (
                  <>
                    <Button
                      className="h-11 rounded-xl gap-2 bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => {
                        setShowCompleteForm(true)
                        setShowRescheduleForm(false)
                      }}
                    >
                      <Stethoscope className="h-4 w-4" />
                      Mark Complete
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 rounded-xl"
                      onClick={() => handleStatusChange('NO_SHOW')}
                      disabled={updateAppointment.isPending}
                    >
                      <AlertCircle className="mr-2 h-4 w-4" />
                      No Show
                    </Button>
                  </>
                )}
              </div>
            )}

            {/* ── Completion form (inline expand) ─────────────── */}
            {showCompleteForm && (
              <div className="rounded-2xl border-2 border-emerald-400/40 bg-emerald-50/50 dark:bg-emerald-900/10 p-5 space-y-4">
                <p className="text-sm font-semibold flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                  <Stethoscope className="h-4 w-4" />
                  Complete Appointment — Fill in clinical details
                </p>

                {/* Patient banner */}
                <div className="rounded-xl bg-emerald-600 p-3 text-white flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center font-bold text-sm shrink-0">
                    {appointment.patientName
                      ? appointment.patientName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                      : '?'}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{appointment.patientName || '—'}</p>
                    <p className="text-xs text-white/80">
                      {formatDate(appointment.date)} · {to12HourTime(appointment.startTime)}
                    </p>
                  </div>
                </div>

                {/* Diagnosis */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Diagnosis / Chief Complaint
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter diagnosis or chief complaint..."
                    className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15 resize-none"
                    value={completionForm.diagnosis}
                    onChange={(e) => setCompletionForm(p => ({ ...p, diagnosis: e.target.value }))}
                  />
                </div>

                {/* Treatment */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Treatment Given <span className="text-muted-foreground font-normal">(medications, procedures, prescriptions)</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Medications prescribed, procedures done, instructions given..."
                    className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15 resize-none"
                    value={completionForm.treatment}
                    onChange={(e) => setCompletionForm(p => ({ ...p, treatment: e.target.value }))}
                  />
                </div>

                {/* Follow-up */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Follow-up</label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCompletionForm(p => ({ ...p, followUpDays: 0 }))}
                      className={cn(
                        'rounded-xl border px-4 py-1.5 text-sm font-medium transition-all',
                        completionForm.followUpDays === 0
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                          : 'border-border/70 text-muted-foreground hover:border-border hover:text-foreground'
                      )}
                    >
                      No follow-up
                    </button>
                    {FOLLOW_UP_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setCompletionForm(p => ({ ...p, followUpDays: opt.value }))}
                        className={cn(
                          'rounded-xl border px-4 py-1.5 text-sm font-medium transition-all',
                          completionForm.followUpDays === opt.value
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                            : 'border-border/70 text-muted-foreground hover:border-border hover:text-foreground'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">
                    Additional Notes <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Any extra observations..."
                    className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15 resize-none"
                    value={completionForm.notes}
                    onChange={(e) => setCompletionForm(p => ({ ...p, notes: e.target.value }))}
                  />
                </div>

                {/* Submit / cancel */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    className="h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 gap-2"
                    onClick={handleCompleteSubmit}
                    disabled={completeAppointment.isPending}
                  >
                    {completeAppointment.isPending
                      ? <><Loader2 className="h-4 w-4 animate-spin" />Saving...</>
                      : <><Check className="h-4 w-4" />Confirm Complete</>
                    }
                  </Button>
                  <Button
                    variant="outline"
                    className="h-11 rounded-xl"
                    onClick={() => {
                      setShowCompleteForm(false)
                      setCompletionForm({ diagnosis: '', treatment: '', followUpDays: 0, notes: '' })
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {/* Reschedule */}
            {!showCompleteForm && (
              !showRescheduleForm ? (
                <Button
                  variant="outline"
                  className="w-full h-11 rounded-xl md:w-auto"
                  onClick={() => setShowRescheduleForm(true)}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reschedule
                </Button>
              ) : (
                <div className="rounded-2xl border-2 border-primary/20 bg-primary/5 p-4 space-y-3">
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <RotateCcw className="h-4 w-4 text-primary" />
                    Reschedule Appointment
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground font-medium">Date</label>
                      <Input
                        type="date"
                        value={rescheduleData.date}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          setRescheduleData({ ...rescheduleData, date: e.target.value })
                        }
                        className="h-11 rounded-xl w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground font-medium">Start Time</label>
                      <Input
                        type="time"
                        value={rescheduleData.startTime}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          setRescheduleData({ ...rescheduleData, startTime: e.target.value })
                        }
                        className="h-11 rounded-xl w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground font-medium">End Time</label>
                      <Input
                        type="time"
                        value={rescheduleData.endTime}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          setRescheduleData({ ...rescheduleData, endTime: e.target.value })
                        }
                        className="h-11 rounded-xl w-full"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      className="h-11 rounded-xl"
                      onClick={handleReschedule}
                      disabled={rescheduleAppointment.isPending}
                    >
                      Save
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 rounded-xl"
                      onClick={() => {
                        setShowRescheduleForm(false)
                        setRescheduleData({ date: '', startTime: '', endTime: '' })
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )
            )}

            {/* Cancel appointment */}
            {!showCompleteForm && (
              <Button
                variant="destructive"
                className="w-full h-11 rounded-xl md:w-auto"
                onClick={handleCancel}
                disabled={cancelAppointment.isPending}
              >
                <X className="mr-2 h-4 w-4" />
                Cancel Appointment
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function InfoRow({ icon: Icon, label, value, mono = false }: {
  icon: typeof Calendar
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn('font-medium text-sm break-all', mono && 'font-mono')}>{value}</p>
      </div>
    </div>
  )
}
