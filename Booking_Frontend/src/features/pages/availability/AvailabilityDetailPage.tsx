import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore, useAvailabilityStore } from '@/store'
import { ROUTES } from '@/constants'
import {
  useAvailability,
  useHolidays,
  useLeaves,
  useUpdateSchedule,
  useAddHoliday,
  useDeleteHoliday,
  useRequestLeave,
  useDeleteLeave,
  useGetSlots,
  checkLeaveConflicts,
} from '@/services/queries/useAvailability'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Badge,
  Button,
  Input,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui'
import { WeeklyScheduleEditor } from '@/components/availability/WeeklyScheduleEditor'
import { ListSkeleton } from '@/components/feedback'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Clock,
  CalendarDays,
  Calendar,
  Plus,
  Trash2,
  FileText,
  AlertTriangle,
  Save,
} from 'lucide-react'
import type { Holiday, Leave } from '@/types'

const SLOT_DURATIONS = [15, 30, 45, 60]

function to12HourTime(time: string): string {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`
}

function getLeaveStatusVariant(status: string): 'default' | 'destructive' | 'secondary' | 'outline' {
  if (status === 'approved') return 'default'
  if (status === 'rejected') return 'destructive'
  return 'secondary'
}

export default function AvailabilityDetailPage() {
  const { doctorId } = useParams<{ doctorId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const store = useAvailabilityStore()

  const isOwner = user?.id === doctorId
  const isClinicAdmin = user?.role === 'clinic_admin'
  const canEdit = isClinicAdmin || isOwner

  // For clinic_admin, pass doctorId explicitly so we fetch the right doctor's data.
  // For the doctor themselves, omit doctorId and use the context-aware (JWT-resolved) endpoint.
  const fetchId = isClinicAdmin ? doctorId : undefined
  const { data: availability, isLoading: loadingAvail } = useAvailability(fetchId)
  const { data: holidays, isLoading: loadingHolidays } = useHolidays(fetchId)
  const { data: leaves, isLoading: loadingLeaves } = useLeaves(fetchId)

  // Mutations
  const updateSchedule = useUpdateSchedule()
  const addHoliday = useAddHoliday()
  const deleteHoliday = useDeleteHoliday()
  const requestLeave = useRequestLeave()
  const deleteLeave = useDeleteLeave()

  // Local state
  const [newHoliday, setNewHoliday] = useState({ holidayDate: '', holidayName: '' })
  const [showHolidayForm, setShowHolidayForm] = useState(false)
  const [newLeave, setNewLeave] = useState({ startDate: '', endDate: '', reason: '' })
  const [showLeaveForm, setShowLeaveForm] = useState(false)
  const [previewDate, setPreviewDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [conflictAppointments, setConflictAppointments] = useState<any[]>([])
  const [showConflictModal, setShowConflictModal] = useState(false)
  const [pendingLeave, setPendingLeave] = useState<{ startDate: string; endDate: string; reason: string } | null>(null)

  // Reset store when switching doctors (avoids stale data from another session)
  useEffect(() => {
    store.reset()
  }, [doctorId])

  // Load availability into store whenever fresh data arrives from API
  useEffect(() => {
    if (availability) {
      store.setSettings(availability)
    }
  }, [availability])

  // Save entire schedule
  const handleSaveSchedule = async () => {
    if (!canEdit) return
    setSaving(true)
    try {
      const result = await updateSchedule.mutateAsync({
        weeklySchedule: store.schedule,
        slotDurationMinutes: store.slotDuration,
        ...(isClinicAdmin && doctorId ? { doctorId } : {}),
      })
      // Sync the returned data back into the store so the UI reflects the saved state
      if (result) {
        store.setSettings(result)
      }
      toast.success('Schedule saved')
    } catch {
      toast.error('Failed to save schedule')
    } finally {
      setSaving(false)
    }
  }

  // Holiday
  const handleAddHoliday = async () => {
    if (!newHoliday.holidayDate) return
    try {
      await addHoliday.mutateAsync(newHoliday)
      toast.success('Holiday added')
      setNewHoliday({ holidayDate: '', holidayName: '' })
      setShowHolidayForm(false)
    } catch {
      toast.error('Failed to add holiday')
    }
  }

  // Leave — check for conflicting appointments before submitting
  const handleRequestLeave = async () => {
    if (!newLeave.startDate || !newLeave.endDate) return
    try {
      const conflictResult = await checkLeaveConflicts(newLeave.startDate, newLeave.endDate)
      if (conflictResult.hasConflicts && conflictResult.conflictingAppointments.length > 0) {
        setConflictAppointments(conflictResult.conflictingAppointments)
        setPendingLeave({ ...newLeave })
        setShowConflictModal(true)
        return
      }
    } catch {
      // if conflict check fails, proceed — backend will enforce
    }
    await submitLeave(newLeave)
  }

  const submitLeave = async (leave: { startDate: string; endDate: string; reason: string }) => {
    try {
      await requestLeave.mutateAsync(leave)
      toast.success('Leave requested')
      setNewLeave({ startDate: '', endDate: '', reason: '' })
      setShowLeaveForm(false)
      setShowConflictModal(false)
      setPendingLeave(null)
      setConflictAppointments([])
    } catch {
      toast.error('Failed to request leave')
    }
  }

  // Slot preview
  const { data: slotsData } = useGetSlots(doctorId || '', previewDate)
  const slots = slotsData || []

  const isLoading = loadingAvail || loadingHolidays || loadingLeaves

  // Hero gradient: emerald for doctor, sky for clinic_admin
  const heroGradient = isClinicAdmin
    ? 'from-sky-500 to-blue-600'
    : 'from-emerald-500 to-teal-600'

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={`animate-in-up rounded-2xl bg-gradient-to-br ${heroGradient} p-6 text-white shadow-lg`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(ROUTES.AVAILABILITY)}
              className="shrink-0 text-white/80 hover:text-white hover:bg-white/20"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Availability Settings</h1>
              <p className="mt-0.5 text-sm text-white/75">
                {canEdit ? 'Manage schedule, leaves, and holidays' : 'View doctor schedule'}
              </p>
            </div>
          </div>
          {canEdit && (
            <Button
              onClick={handleSaveSchedule}
              disabled={saving || isLoading}
              className="shrink-0 bg-white text-emerald-700 hover:bg-white/90 font-semibold shadow-sm"
            >
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Saving...' : 'Save Schedule'}
            </Button>
          )}
        </div>
      </div>

      {/* Slot Duration — pill toggles */}
      <Card className="animate-in-up delay-100 rounded-2xl border border-border/60 bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="icon-gradient-primary flex h-8 w-8 items-center justify-center rounded-xl">
              <Clock className="h-4 w-4 text-white" />
            </div>
            Slot Duration
          </CardTitle>
          <CardDescription>Duration for each appointment slot</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {SLOT_DURATIONS.map((d) => (
              <button
                key={d}
                onClick={() => store.setSlotDuration(d)}
                className={`rounded-xl border px-5 py-2 text-sm font-medium transition-all ${
                  store.slotDuration === d
                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-muted/40 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {d} min
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Weekly Schedule */}
      <Card className="animate-in-up delay-200 rounded-2xl border border-border/60 bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="icon-gradient-blue flex h-8 w-8 items-center justify-center rounded-xl">
              <CalendarDays className="h-4 w-4 text-white" />
            </div>
            Weekly Schedule
          </CardTitle>
          <CardDescription>Configure working days and session times</CardDescription>
        </CardHeader>
        <CardContent>
          <WeeklyScheduleEditor
            schedule={store.schedule}
            isLoading={isLoading}
            disabled={!canEdit}
            onToggleDay={(day, working) => store.updateDay(day, working)}
            onAddSession={(day, start, end) => store.addSession(day, start, end)}
            onRemoveSession={(day, idx) => store.removeSession(day, idx)}
          />
        </CardContent>
      </Card>

      {/* Holidays */}
      {canEdit && (
        <Card className="animate-in-up delay-300 rounded-2xl border border-border/60 bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="icon-gradient-orange flex h-8 w-8 items-center justify-center rounded-xl">
                  <Calendar className="h-4 w-4 text-white" />
                </div>
                Holidays
              </CardTitle>
              <CardDescription className="mt-0.5">Mark clinic-wide or personal off days</CardDescription>
            </div>
            {!showHolidayForm && (
              <Button size="sm" onClick={() => setShowHolidayForm(true)} variant="outline" className="shrink-0">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Holiday
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {showHolidayForm && (
              <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border/60 bg-muted/30 p-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">Date</label>
                  <Input
                    type="date"
                    value={newHoliday.holidayDate}
                    onChange={(e) => setNewHoliday({ ...newHoliday, holidayDate: e.target.value })}
                    className="w-40 rounded-xl"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">Name</label>
                  <Input
                    type="text"
                    placeholder="Holiday name"
                    value={newHoliday.holidayName}
                    onChange={(e) => setNewHoliday({ ...newHoliday, holidayName: e.target.value })}
                    className="w-48 rounded-xl"
                  />
                </div>
                <Button size="sm" onClick={handleAddHoliday} disabled={addHoliday.isPending}>
                  Save
                </Button>
                <Button variant="outline" size="sm" onClick={() => setShowHolidayForm(false)}>
                  Cancel
                </Button>
              </div>
            )}

            {loadingHolidays ? (
              <ListSkeleton items={3} />
            ) : holidays && holidays.length > 0 ? (
              <div className="space-y-2">
                {holidays.map((h: Holiday) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3 hover:bg-accent/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                        {h.date}
                      </span>
                      <p className="font-medium text-sm">
                        {h.holidayName || h.reason || 'Holiday'}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteHoliday.mutateAsync(h.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">No holidays configured</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Leaves */}
      {canEdit && (
        <Card className="animate-in-up delay-400 rounded-2xl border border-border/60 bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="icon-gradient-pink flex h-8 w-8 items-center justify-center rounded-xl">
                  <FileText className="h-4 w-4 text-white" />
                </div>
                Leave Management
              </CardTitle>
              <CardDescription className="mt-0.5">Request and manage leave periods</CardDescription>
            </div>
            {!showLeaveForm && (
              <Button size="sm" onClick={() => setShowLeaveForm(true)} variant="outline" className="shrink-0">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Request Leave
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {showLeaveForm && (
              <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border/60 bg-muted/30 p-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">From</label>
                  <Input
                    type="date"
                    value={newLeave.startDate}
                    onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })}
                    className="w-40 rounded-xl"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">To</label>
                  <Input
                    type="date"
                    value={newLeave.endDate}
                    onChange={(e) => setNewLeave({ ...newLeave, endDate: e.target.value })}
                    className="w-40 rounded-xl"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">Reason</label>
                  <Input
                    type="text"
                    placeholder="Reason"
                    value={newLeave.reason}
                    onChange={(e) => setNewLeave({ ...newLeave, reason: e.target.value })}
                    className="w-48 rounded-xl"
                  />
                </div>
                <Button size="sm" onClick={handleRequestLeave}>
                  Save
                </Button>
                <Button variant="outline" size="sm" onClick={() => setShowLeaveForm(false)}>
                  Cancel
                </Button>
              </div>
            )}

            {loadingLeaves ? (
              <ListSkeleton items={3} />
            ) : leaves && leaves.length > 0 ? (
              <div className="space-y-2">
                {leaves.map((l: Leave) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3 hover:bg-accent/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                        {l.startDate} – {l.endDate}
                      </span>
                      <p className="text-sm text-muted-foreground">{l.reason}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getLeaveStatusVariant(l.status)} className="capitalize">
                        {l.status}
                      </Badge>
                      {(l.status === 'pending' || isClinicAdmin) && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          disabled={deleteLeave.isPending}
                          onClick={() => deleteLeave.mutateAsync({ id: l.id, asAdmin: isClinicAdmin })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">No leave records</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Leave conflict warning modal */}
      <Dialog open={showConflictModal} onOpenChange={setShowConflictModal}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Leave Conflicts with Existing Appointments
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            The following {conflictAppointments.length} appointment(s) fall within the requested leave period and will be affected:
          </p>
          <div className="max-h-60 space-y-2 overflow-y-auto">
            {conflictAppointments.map((apt: any, i: number) => (
              <div
                key={apt.id ?? i}
                className="flex items-center justify-between rounded-xl border border-border/60 p-2 text-sm"
              >
                <div>
                  <p className="font-medium">{apt.patientName || `Patient ${String(apt.patientId ?? '').slice(0, 8)}`}</p>
                  <p className="text-muted-foreground">{apt.date ?? apt.appointmentDate} • {apt.startTime}</p>
                </div>
                <Badge variant="outline">{String(apt.status ?? '').toLowerCase()}</Badge>
              </div>
            ))}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => { setShowConflictModal(false); setPendingLeave(null) }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={requestLeave.isPending}
              onClick={() => pendingLeave && submitLeave(pendingLeave)}
            >
              {requestLeave.isPending ? 'Requesting...' : 'Proceed Anyway'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Slot Preview */}
      <Card className="animate-in-up delay-400 rounded-2xl border border-border/60 bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="icon-gradient-teal flex h-8 w-8 items-center justify-center rounded-xl">
              <Clock className="h-4 w-4 text-white" />
            </div>
            Preview Available Slots
          </CardTitle>
          <CardDescription>Select a date to see available appointment slots</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            type="date"
            value={previewDate}
            onChange={(e) => setPreviewDate(e.target.value)}
            className="w-48 rounded-xl focus:ring-primary/15"
          />
          {previewDate && slots.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {slots.map((slot: any, i: number) => (
                <div
                  key={i}
                  className={`rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors ${
                    slot.status === 'AVAILABLE'
                      ? 'border-primary/30 bg-primary/8 text-primary'
                      : 'border-border bg-muted text-muted-foreground line-through'
                  }`}
                >
                  {to12HourTime(slot.startTime)}
                </div>
              ))}
            </div>
          )}
          {previewDate && slots.length === 0 && (
            <p className="text-sm text-muted-foreground">No slots available for this date</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
