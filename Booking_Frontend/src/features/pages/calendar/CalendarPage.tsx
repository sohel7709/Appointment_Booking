import { useState, useMemo } from 'react'
import { useAppointments, useCreateAppointment } from '@/services/queries/useAppointments'
import { useDoctors } from '@/services/queries/useDoctors'
import { useServices } from '@/services/queries/useServices'
import { useAvailabilitySchedule } from '@/services/queries/useAvailability'
import { Card, CardContent, Button, Badge, Input, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui'
import { Skeleton } from '@/components/feedback'
import { to12HourTime } from '@/utils/date'
import { useAuthStore } from '@/store'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, Plus, Clock, User } from 'lucide-react'
import type { AppointmentStatus } from '@/types'

type ViewMode = 'day' | 'week' | 'month'

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function getStatusBadgeVariant(status: AppointmentStatus) {
  switch (status) { case 'CONFIRMED': return 'default'; case 'COMPLETED': return 'secondary'; case 'CANCELLED': return 'destructive'; case 'NO_SHOW': return 'outline'; default: return 'secondary' }
}

function formatDate(dateStr: string) { return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) }

const HOURS = Array.from({ length: 10 }, (_, i) => `${(i + 8).toString().padStart(2, '0')}:00`)

export default function CalendarPage() {
  const { user } = useAuthStore()
  const [viewMode, setViewMode] = useState<ViewMode>('month')
  const today = new Date()
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState(today.toISOString().split('T')[0])
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [createForm, setCreateForm] = useState({
    patientId: '',
    doctorId: user?.role === 'doctor' ? user.id : '',
    serviceId: '',
    date: today.toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '09:30',
    appointmentType: 'WALK_IN' as 'WALK_IN' | 'ONLINE_BOOKING' | 'EMERGENCY',
    remarks: '',
  })

  const { data: appointmentsData, isLoading } = useAppointments({
    startDate: new Date(currentYear, currentMonth, 1).toISOString().split('T')[0],
    endDate: new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0],
  })
  const { data: doctorsData } = useDoctors()
  const { data: servicesData } = useServices({ isActive: true })
  const createAppointment = useCreateAppointment()
  const appointments = appointmentsData?.data || []

  // Doctor-only: combined schedule endpoint for availability + leaves overlay
  const isDoctor = user?.role === 'doctor'
  const monthStart = new Date(currentYear, currentMonth, 1).toISOString().split('T')[0]
  const monthEnd = new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0]
  const { data: scheduleData } = useAvailabilitySchedule({
    startDate: monthStart,
    endDate: monthEnd,
    enabled: isDoctor,
  })

  const scheduleByDate = useMemo(() => {
    const map = new Map<string, { isHoliday: boolean; isOnLeave: boolean; isWorkingDay: boolean }>()
    if (!scheduleData?.days) return map
    for (const entry of scheduleData.days) {
      map.set(entry.date, { isHoliday: entry.isHoliday, isOnLeave: entry.isOnLeave, isWorkingDay: entry.isWorkingDay })
    }
    return map
  }, [scheduleData])

  const getDayOverlayClass = (date: string, isCurrentMonth: boolean): string => {
    if (!isDoctor || !isCurrentMonth) return ''
    const info = scheduleByDate.get(date)
    if (!info) return ''
    if (info.isOnLeave || info.isHoliday) return 'bg-red-50 dark:bg-red-950/20'
    if (!info.isWorkingDay) return 'bg-muted/60'
    return ''
  }

  const navigateMonth = (direction: number) => {
    const newDate = new Date(currentYear, currentMonth + direction, 1)
    setCurrentYear(newDate.getFullYear()); setCurrentMonth(newDate.getMonth())
  }

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate()
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay()
  const getAppointmentsForDate = (date: string) => appointments.filter((a) => a.date === date)

  const getWeekDays = () => {
    const selected = new Date(selectedDate)
    const startOfWeek = new Date(selected); startOfWeek.setDate(selected.getDate() - selected.getDay())
    const days: string[] = []
    for (let i = 0; i < 7; i++) { const day = new Date(startOfWeek); day.setDate(startOfWeek.getDate() + i); days.push(day.toISOString().split('T')[0]) }
    return days
  }

  const handleCreateAppointment = async () => {
    if (!createForm.patientId || !createForm.doctorId) { toast.error('Please fill in all required fields'); return }
    try {
      await createAppointment.mutateAsync({
        patientId: createForm.patientId, doctorId: createForm.doctorId,
        serviceId: createForm.serviceId, date: createForm.date,
        startTime: createForm.startTime, endTime: createForm.endTime,
        appointmentType: createForm.appointmentType, remarks: createForm.remarks || undefined,
      })
      toast.success('Appointment created'); setShowCreateDialog(false)
      setCreateForm({ patientId: '', doctorId: user?.role === 'doctor' ? user.id : '', serviceId: '', date: today.toISOString().split('T')[0], startTime: '09:00', endTime: '09:30', appointmentType: 'WALK_IN', remarks: '' })
    } catch { toast.error('Failed to create appointment') }
  }

  const statusColor = (s: AppointmentStatus) => s === 'CONFIRMED' ? 'bg-blue-100 text-blue-800' : s === 'COMPLETED' ? 'bg-green-100 text-green-800' : s === 'CANCELLED' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'

  const renderMonthView = () => {
    const dim = getDaysInMonth(currentYear, currentMonth); const fd = getFirstDayOfMonth(currentYear, currentMonth)
    const prev = getDaysInMonth(currentYear, currentMonth - 1)
    const days: { day: number; isCurrentMonth: boolean; date: string }[] = []
    for (let i = fd - 1; i >= 0; i--) days.push({ day: prev - i, isCurrentMonth: false, date: new Date(currentYear, currentMonth - 1, prev - i).toISOString().split('T')[0] })
    for (let d = 1; d <= dim; d++) days.push({ day: d, isCurrentMonth: true, date: new Date(currentYear, currentMonth, d).toISOString().split('T')[0] })
    const remaining = 42 - days.length
    for (let d = 1; d <= remaining; d++) days.push({ day: d, isCurrentMonth: false, date: new Date(currentYear, currentMonth + 1, d).toISOString().split('T')[0] })

    return (
      <div className="grid grid-cols-7 gap-1">
        {DAYS_OF_WEEK.map(d => <div key={d} className="p-2 text-center text-sm font-medium text-muted-foreground">{d}</div>)}
        {days.map((day, idx) => {
          const dayApps = getAppointmentsForDate(day.date)
          const isToday = day.date === today.toISOString().split('T')[0]
          return (
            <div key={idx} onClick={() => { setSelectedDate(day.date); if (viewMode === 'month') setViewMode('day') }}
              className={`min-h-[100px] cursor-pointer rounded-md border p-1 transition-colors hover:bg-accent ${day.isCurrentMonth ? getDayOverlayClass(day.date, day.isCurrentMonth) || 'bg-background' : 'bg-muted/30'} ${isToday ? 'border-primary' : ''}`}>
              <div className={`text-sm font-medium ${isToday ? 'text-primary' : ''}`}>{day.day}</div>
              <div className="space-y-0.5">
                {dayApps.slice(0, 3).map(apt => <div key={apt.id} className={`truncate rounded px-1 py-0.5 text-xs ${statusColor(apt.status)}`}>{to12HourTime(apt.startTime)}</div>)}
                {dayApps.length > 3 && <div className="text-xs text-muted-foreground">+{dayApps.length - 3} more</div>}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const renderWeekView = () => {
    const weekDays = getWeekDays()
    return (
      <div className="space-y-2">
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map(date => { const da = getAppointmentsForDate(date); const isToday = date === today.toISOString().split('T')[0]
            return (<div key={date} onClick={() => setSelectedDate(date)} className={`cursor-pointer rounded-md border p-2 text-center transition-colors hover:bg-accent ${isToday ? 'border-primary' : ''}`}>
              <div className="text-sm font-medium">{DAYS_OF_WEEK[new Date(date).getDay()]}</div>
              <div className={`text-lg font-bold ${isToday ? 'text-primary' : ''}`}>{new Date(date).getDate()}</div>
              <div className="text-xs text-muted-foreground">{da.length} apps</div>
            </div>) })}
        </div>
        <div className="space-y-1">
          {HOURS.map(hour => {
            const ha = appointments.filter(a => a.date === selectedDate && a.startTime.startsWith(hour.split(':')[0]))
            return (<div key={hour} className="flex gap-2 rounded-md border p-2">
              <div className="w-16 text-sm text-muted-foreground">{hour}</div>
              <div className="flex flex-1 flex-wrap gap-1">
                {ha.length > 0 ? ha.map(apt => <div key={apt.id} className={`rounded px-2 py-1 text-xs ${statusColor(apt.status)}`}><span className="font-medium">{to12HourTime(apt.startTime)}</span> - {apt.patientName || apt.patientId.slice(0, 8)}</div>) : <span className="text-sm text-muted-foreground">Available</span>}
              </div>
            </div>)
          })}
        </div>
      </div>
    )
  }

  const renderDayView = () => (
    <div className="space-y-1">
      <h3 className="mb-4 text-lg font-semibold">{formatDate(selectedDate)}</h3>
      {HOURS.map(hour => {
        const ha = appointments.filter(a => a.date === selectedDate && a.startTime.startsWith(hour.split(':')[0]))
        return (<div key={hour} className="flex gap-2 rounded-md border p-3">
          <div className="w-16 text-sm text-muted-foreground">{hour}</div>
          <div className="flex flex-1 flex-wrap gap-1">
            {ha.length > 0 ? ha.map(apt => (<div key={apt.id} className="flex items-center gap-2 rounded-md bg-accent p-2">
              <Clock className="h-3 w-3 text-muted-foreground" /><span className="text-sm font-medium">{to12HourTime(apt.startTime)}</span>
              <User className="h-3 w-3 text-muted-foreground" /><span className="text-sm">{apt.patientName || apt.patientId.slice(0, 8)}</span>
              <Badge variant={getStatusBadgeVariant(apt.status)} className="text-xs">{apt.status.charAt(0) + apt.status.slice(1).toLowerCase()}</Badge>
            </div>)) : <span className="text-sm text-muted-foreground">No appointments</span>}
          </div>
        </div>)
      })}
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-2xl font-bold">Calendar</h2><p className="text-muted-foreground">View and manage appointments</p></div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border">
            {(['day','week','month'] as ViewMode[]).map(mode => (
              <Button key={mode} variant={viewMode === mode ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode(mode)} className="rounded-none first:rounded-l-md last:rounded-r-md">
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </Button>
            ))}
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />New Appointment</Button></DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader><DialogTitle>Create Appointment</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><label className="mb-1 block text-sm font-medium">Patient ID</label><Input value={createForm.patientId} onChange={(e) => setCreateForm({...createForm, patientId: e.target.value})} placeholder="Enter patient ID" /></div>
                {user?.role !== 'doctor' && (<div><label className="mb-1 block text-sm font-medium">Doctor</label><select value={createForm.doctorId} onChange={(e) => setCreateForm({...createForm, doctorId: e.target.value})} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"><option value="">Select doctor</option>{doctorsData?.data?.map((doc: any) => (<option key={doc.id} value={doc.id}>{doc.firstName} {doc.lastName}</option>))}</select></div>)}
                <div><label className="mb-1 block text-sm font-medium">Service (Optional)</label><select value={createForm.serviceId} onChange={(e) => setCreateForm({...createForm, serviceId: e.target.value})} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"><option value="">No service selected</option>{servicesData?.data?.map((svc: any) => (<option key={svc.id} value={svc.id}>{svc.name}</option>))}</select></div>
                <div><label className="mb-1 block text-sm font-medium">Date</label><Input type="date" value={createForm.date} onChange={(e) => setCreateForm({...createForm, date: e.target.value})} /></div>
                <div className="grid grid-cols-2 gap-2"><div><label className="mb-1 block text-sm font-medium">Start</label><Input type="time" value={createForm.startTime} onChange={(e) => setCreateForm({...createForm, startTime: e.target.value})} /></div><div><label className="mb-1 block text-sm font-medium">End</label><Input type="time" value={createForm.endTime} onChange={(e) => setCreateForm({...createForm, endTime: e.target.value})} /></div></div>
                <div><label className="mb-1 block text-sm font-medium">Type</label><select value={createForm.appointmentType} onChange={(e) => setCreateForm({...createForm, appointmentType: e.target.value as 'WALK_IN' | 'ONLINE_BOOKING' | 'EMERGENCY'})} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"><option value="WALK_IN">Walk In</option><option value="ONLINE_BOOKING">Online Booking</option><option value="EMERGENCY">Emergency</option></select></div>
                <div><label className="mb-1 block text-sm font-medium">Remarks (optional)</label><textarea value={createForm.remarks} onChange={(e) => setCreateForm({...createForm, remarks: e.target.value})} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" rows={3} /></div>
                <Button onClick={handleCreateAppointment} disabled={createAppointment.isPending} className="w-full">{createAppointment.isPending ? 'Creating...' : 'Create Appointment'}</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><Button variant="outline" size="icon" onClick={() => navigateMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button><h3 className="text-lg font-semibold">{MONTHS[currentMonth]} {currentYear}</h3><Button variant="outline" size="icon" onClick={() => navigateMonth(1)}><ChevronRight className="h-4 w-4" /></Button></div>
        <Button variant="outline" size="sm" onClick={() => { const n = new Date(); setCurrentYear(n.getFullYear()); setCurrentMonth(n.getMonth()); setSelectedDate(n.toISOString().split('T')[0]) }}>Today</Button>
      </div>
      {isDoctor && (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-red-100 border border-red-200 dark:bg-red-950/40" />Leave / Off</span>
      <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-muted/60 border" />Non-working day</span>
      <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-background border border-primary" />Working day</span>
    </div>
  )}
  {isLoading ? <div className="space-y-4"><Skeleton className="h-64 w-full" /></div> : <Card><CardContent className="p-4">{viewMode === 'month' && renderMonthView()}{viewMode === 'week' && renderWeekView()}{viewMode === 'day' && renderDayView()}</CardContent></Card>}
    </div>
  )
}