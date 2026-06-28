import { useState, type ChangeEvent } from 'react'
import { useAppointments } from '@/services/queries/useAppointments'
import {
  useUpdateAppointment,
  useCancelAppointment,
  useCompleteAppointment,
} from '@/services/queries/useAppointments'
import { useCreatePrescription } from '@/services/queries/usePrescriptions'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store'
import { ROUTES } from '@/constants'
import { Button, Input } from '@/components/ui'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui'
import { to12HourTime } from '@/utils/date'
import { Skeleton } from '@/components/feedback'
import PrescriptionBuilder from '@/components/prescription/PrescriptionBuilder'
import { toast } from 'sonner'
import {
  Search,
  Calendar,
  Clock,
  User,
  Check,
  X,
  AlertCircle,
  Loader2,
  Stethoscope,
  FileText,
} from 'lucide-react'
import { cn } from '@/utils/helpers'
import type { Appointment, AppointmentStatus } from '@/types'
import type { PrescribedMedicineDto } from '@/types/prescription'

const FOLLOW_UP_OPTIONS = [
  { value: 3, label: '3d' },
  { value: 7, label: '7d' },
  { value: 10, label: '10d' },
  { value: 15, label: '15d' },
  { value: 30, label: '30d' },
]

function getStatusStyle(status: AppointmentStatus) {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    case 'PENDING':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
    case 'CANCELLED':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'COMPLETED':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'NO_SHOW':
      return 'bg-gray-100 text-gray-600 dark:bg-gray-800/50 dark:text-gray-400'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatType(type: string) {
  return type.replace(/_/g, ' ').charAt(0).toUpperCase() + type.replace(/_/g, ' ').slice(1).toLowerCase()
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function DoctorAppointmentsPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const limit = 10

  // Completion dialog state
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false)
  const [completingAppointment, setCompletingAppointment] = useState<Appointment | null>(null)
  const [activeTab, setActiveTab] = useState<'clinical' | 'prescription'>('clinical')
  const [completionForm, setCompletionForm] = useState({
    diagnosis: '',
    treatment: '',
    notes: '',
    followUpDays: 0,
  })
  const [medicines, setMedicines] = useState<PrescribedMedicineDto[]>([])
  const [advice, setAdvice] = useState('')

  const { data, isLoading, error } = useAppointments({
    page,
    limit,
    doctorId: user?.id,
    status: statusFilter || undefined,
    date: selectedDate || undefined,
    search: search || undefined,
  })

  const updateAppointment = useUpdateAppointment()
  const cancelAppointment = useCancelAppointment()
  const completeAppointment = useCompleteAppointment()
  const createPrescription = useCreatePrescription()

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      await updateAppointment.mutateAsync({ id, data: { status } })
      toast.success(`Appointment ${status.toLowerCase()}`)
    } catch {
      toast.error('Failed to update appointment status')
    }
  }

  const handleCancel = async (id: string) => {
    try {
      await cancelAppointment.mutateAsync(id)
      toast.success('Appointment cancelled')
    } catch {
      toast.error('Failed to cancel appointment')
    }
  }

  const openCompleteDialog = (apt: Appointment) => {
    setCompletingAppointment(apt)
    setCompletionForm({ diagnosis: '', treatment: '', notes: '', followUpDays: 0 })
    setMedicines([])
    setAdvice('')
    setActiveTab('clinical')
    setCompleteDialogOpen(true)
  }

  const handleCompleteWithNotes = async () => {
    if (!completingAppointment) return
    try {
      await completeAppointment.mutateAsync({
        id: completingAppointment.id,
        diagnosis: completionForm.diagnosis || undefined,
        treatment: completionForm.treatment || undefined,
        followUpDays: completionForm.followUpDays || undefined,
      })
      if (completionForm.followUpDays > 0) {
        toast.success(`Completed — Follow-up in ${completionForm.followUpDays} days`)
      } else {
        toast.success('Appointment completed')
      }
      setCompleteDialogOpen(false)
      setCompletingAppointment(null)
    } catch {
      toast.error('Failed to complete appointment')
    }
  }

  const handleSavePrescription = async () => {
    if (!completingAppointment) return
    const validMedicines = medicines.filter(m => m.drugName.trim() && m.dosage.trim() && m.frequency && m.duration.trim())
    try {
      await createPrescription.mutateAsync({
        appointmentId: completingAppointment.id,
        data: {
          diagnosis: completionForm.diagnosis || undefined,
          treatment: completionForm.treatment || undefined,
          medicines: validMedicines.length > 0 ? validMedicines : undefined,
          advice: advice || undefined,
          followUpDays: completionForm.followUpDays || undefined,
        },
      })
      toast.success('Prescription saved & appointment completed')
      setCompleteDialogOpen(false)
      setCompletingAppointment(null)
    } catch {
      toast.error('Failed to save prescription')
    }
  }

  const appointments: Appointment[] = data?.data || []

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-4">
        <p className="text-destructive">Failed to load appointments. Please try again.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">My Appointments</h2>
        <p className="text-muted-foreground">View and manage your assigned appointments</p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search appointments..."
            value={search}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-9 rounded-xl focus:ring-primary/15"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => setStatusFilter(e.target.value)}
          className="h-10 w-44 rounded-xl border border-border/70 bg-background px-3 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="NO_SHOW">No Show</option>
        </select>
        <Input
          type="date"
          value={selectedDate}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setSelectedDate(e.target.value)}
          className="w-40 rounded-xl focus:ring-primary/15"
        />
      </div>

      {/* Appointment List */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-border/60 bg-card p-12 text-center">
          <Calendar className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-2 font-medium">No appointments found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try adjusting your filters or date range
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {appointments.map((apt) => (
            <div
              key={apt.id}
              className="rounded-xl border border-border/60 bg-card p-3.5 flex items-center gap-4 hover:border-primary/30 hover:bg-accent/40 transition-all cursor-pointer"
              onClick={() => navigate(`${ROUTES.APPOINTMENTS}/${apt.id}`)}
            >
              {/* Patient avatar */}
              <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold">
                {apt.patientName ? getInitials(apt.patientName) : <User className="h-5 w-5" />}
              </div>

              {/* Patient + Date */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">
                  {apt.patientName || `Patient ${apt.patientId.slice(0, 8)}`}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                  <Calendar className="h-3 w-3 shrink-0" />
                  {formatDate(apt.date)}
                  <span className="mx-0.5">·</span>
                  <Clock className="h-3 w-3 shrink-0" />
                  {to12HourTime(apt.startTime)} – {to12HourTime(apt.endTime)}
                </p>
              </div>

              {/* Type */}
              <span className="hidden sm:inline-flex shrink-0 rounded-lg border border-border/60 px-2 py-1 text-xs text-muted-foreground">
                {formatType(apt.type)}
              </span>

              {/* Status badge */}
              <span className={cn(
                'shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium',
                getStatusStyle(apt.status)
              )}>
                {apt.status.charAt(0) + apt.status.slice(1).toLowerCase().replace('_', ' ')}
              </span>

              {/* Action buttons */}
              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                {apt.status === 'PENDING' && (
                  <button
                    className="h-8 w-8 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/20 flex items-center justify-center transition-colors"
                    onClick={() => handleStatusChange(apt.id, 'CONFIRMED')}
                    disabled={updateAppointment.isPending}
                    title="Confirm"
                  >
                    <Check className="h-4 w-4 text-green-600" />
                  </button>
                )}
                {apt.status === 'CONFIRMED' && (
                  <button
                    className="h-8 w-8 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/20 flex items-center justify-center transition-colors"
                    onClick={() => openCompleteDialog(apt)}
                    disabled={completeAppointment.isPending}
                    title="Complete"
                  >
                    <Stethoscope className="h-4 w-4 text-green-600" />
                  </button>
                )}
                {(apt.status === 'PENDING' || apt.status === 'CONFIRMED') && (
                  <>
                    <button
                      className="h-8 w-8 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/20 flex items-center justify-center transition-colors"
                      onClick={() => handleCancel(apt.id)}
                      disabled={cancelAppointment.isPending}
                      title="Cancel"
                    >
                      <X className="h-4 w-4 text-red-600" />
                    </button>
                    <button
                      className="h-8 w-8 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/20 flex items-center justify-center transition-colors"
                      onClick={() => handleStatusChange(apt.id, 'NO_SHOW')}
                      disabled={updateAppointment.isPending}
                      title="No Show"
                    >
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {/* Pagination */}
          {data?.pagination && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Page {page} of {data.pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  disabled={!data.pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Completion Dialog */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Complete Appointment</DialogTitle>
            <DialogDescription>
              Record clinical notes and optionally add a digital prescription.
            </DialogDescription>
          </DialogHeader>

          {completingAppointment && (
            <div className="space-y-4">
              {/* Patient banner */}
              <div className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 p-4 text-white">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center text-white font-bold text-sm">
                    {completingAppointment.patientName ? getInitials(completingAppointment.patientName) : '?'}
                  </div>
                  <div>
                    <p className="font-semibold">
                      {completingAppointment.patientName || `Patient ${completingAppointment.patientId.slice(0, 8)}`}
                    </p>
                    <p className="text-sm text-white/80">
                      {formatDate(completingAppointment.date)} · {to12HourTime(completingAppointment.startTime)} – {to12HourTime(completingAppointment.endTime)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex rounded-xl bg-muted/50 p-1 gap-1">
                <button
                  type="button"
                  className={cn(
                    'flex-1 rounded-lg py-2 text-sm font-medium transition-all',
                    activeTab === 'clinical'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                  onClick={() => setActiveTab('clinical')}
                >
                  Clinical Summary
                </button>
                <button
                  type="button"
                  className={cn(
                    'flex-1 rounded-lg py-2 text-sm font-medium transition-all flex items-center justify-center gap-1.5',
                    activeTab === 'prescription'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                  onClick={() => setActiveTab('prescription')}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Prescription
                  {medicines.length > 0 && (
                    <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-xs text-primary font-medium">
                      {medicines.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Tab: Clinical Summary */}
              {activeTab === 'clinical' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Diagnosis / Chief Complaint</label>
                    <textarea
                      className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                      rows={3}
                      placeholder="Enter diagnosis or chief complaint..."
                      value={completionForm.diagnosis}
                      onChange={(e) => setCompletionForm(prev => ({ ...prev, diagnosis: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Treatment Given</label>
                    <textarea
                      className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                      rows={3}
                      placeholder="Procedures, treatments provided..."
                      value={completionForm.treatment}
                      onChange={(e) => setCompletionForm(prev => ({ ...prev, treatment: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Follow-up (Optional)</label>
                    <div className="flex flex-wrap gap-2">
                      <button type="button"
                        className={cn('rounded-xl border px-4 py-1.5 text-sm font-medium transition-all',
                          completionForm.followUpDays === 0 ? 'border-primary bg-primary/10 text-primary' : 'border-border/70 text-muted-foreground hover:border-border hover:text-foreground')}
                        onClick={() => setCompletionForm(prev => ({ ...prev, followUpDays: 0 }))}>
                        None
                      </button>
                      {FOLLOW_UP_OPTIONS.map(opt => (
                        <button key={opt.value} type="button"
                          className={cn('rounded-xl border px-4 py-1.5 text-sm font-medium transition-all',
                            completionForm.followUpDays === opt.value ? 'border-primary bg-primary/10 text-primary' : 'border-border/70 text-muted-foreground hover:border-border hover:text-foreground')}
                          onClick={() => setCompletionForm(prev => ({ ...prev, followUpDays: opt.value }))}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Prescription */}
              {activeTab === 'prescription' && (
                <PrescriptionBuilder
                  medicines={medicines}
                  advice={advice}
                  onChange={(m, a) => { setMedicines(m); setAdvice(a) }}
                />
              )}

              {/* Footer */}
              <div className="flex gap-3 pt-1 border-t border-border/40">
                <Button
                  variant="outline"
                  className="flex-1 h-11 rounded-xl"
                  onClick={handleCompleteWithNotes}
                  disabled={completeAppointment.isPending || createPrescription.isPending}
                >
                  {completeAppointment.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Completing...</> : <><Check className="mr-2 h-4 w-4" />Complete without Rx</>}
                </Button>
                <Button
                  className="flex-1 h-11 rounded-xl"
                  onClick={handleSavePrescription}
                  disabled={completeAppointment.isPending || createPrescription.isPending}
                >
                  {createPrescription.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : <><FileText className="mr-2 h-4 w-4" />Save & Send Prescription</>}
                </Button>
                <DialogClose asChild>
                  <Button variant="ghost" className="h-11 rounded-xl px-3" onClick={() => { setCompletingAppointment(null); setCompleteDialogOpen(false) }}>
                    <X className="h-4 w-4" />
                  </Button>
                </DialogClose>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
