import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store'
import { StatCard } from '@/components/data-display'
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from '@/components/ui'
import { DashboardSkeleton } from '@/components/feedback'
import { EmptyState } from '@/components/feedback'
import { useClinicDashboardMetrics } from '@/services/queries/useDashboard'
import { useAppointments } from '@/services/queries/useAppointments'
import { usePatients } from '@/services/queries/usePatients'
import { ROUTES } from '@/constants'
import {
  Calendar,
  Users,
  Clock,
  FileText,
  Plus,
  UserPlus,
  Stethoscope,
  Search,
  ExternalLink,
  CheckCircle,
  Zap,
} from 'lucide-react'
import { to12HourTime } from '@/utils/date'
import { cn } from '@/utils'
import type { AppointmentStatus } from '@/types'

const today = new Date().toISOString().split('T')[0]

const statusConfig: Record<AppointmentStatus, { label: string; className: string; dot: string }> = {
  CONFIRMED: { label: 'Confirmed', className: 'text-success bg-success/10 border-success/20', dot: 'bg-success' },
  COMPLETED: { label: 'Completed', className: 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50', dot: 'bg-blue-500' },
  CANCELLED: { label: 'Cancelled', className: 'text-danger bg-danger/10 border-danger/20', dot: 'bg-danger' },
  PENDING: { label: 'Pending', className: 'text-warning bg-warning/10 border-warning/20', dot: 'bg-warning' },
  NO_SHOW: { label: 'No Show', className: 'text-muted-foreground bg-muted border-border', dot: 'bg-muted-foreground' },
}

export default function ReceptionistDashboard() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [search, setSearch] = useState('')

  const { data: metrics, isLoading: metricsLoading } = useClinicDashboardMetrics()
  const { data: todayData, isLoading: todayLoading } = useAppointments({ date: today, limit: 20 })
  const { data: upcomingData, isLoading: upcomingLoading } = useAppointments({
    startDate: today,
    limit: 8,
    status: 'CONFIRMED',
  })
  const { data: patientsData } = usePatients({ limit: 1 })

  const todayAppointments = todayData?.data ?? []
  const upcomingAppointments = upcomingData?.data ?? []
  const totalPatients = patientsData?.pagination?.total ?? metrics?.totalPatients ?? 0

  const q = search.toLowerCase()
  const filteredToday = q
    ? todayAppointments.filter(
        (a) =>
          a.patientName?.toLowerCase().includes(q) ||
          a.doctorName?.toLowerCase().includes(q) ||
          a.type?.toLowerCase().includes(q)
      )
    : todayAppointments

  const filteredUpcoming = q
    ? upcomingAppointments.filter(
        (a) =>
          a.patientName?.toLowerCase().includes(q) ||
          a.doctorName?.toLowerCase().includes(q)
      )
    : upcomingAppointments

  if (metricsLoading) return <DashboardSkeleton />

  const quickActions = [
    { label: 'New Appointment', href: ROUTES.APPOINTMENT_CREATE, icon: Plus, gradient: 'icon-gradient-primary', primary: true },
    { label: 'Add Patient', href: ROUTES.PATIENT_CREATE, icon: UserPlus, gradient: 'icon-gradient-blue' },
    { label: 'View Patients', href: ROUTES.PATIENTS, icon: Users, gradient: 'icon-gradient-green' },
    { label: 'Availability', href: ROUTES.AVAILABILITY, icon: Stethoscope, gradient: 'icon-gradient-teal' },
    { label: 'Calendar', href: ROUTES.CALENDAR, icon: Calendar, gradient: 'icon-gradient-orange' },
    { label: 'All Appointments', href: ROUTES.APPOINTMENTS, icon: FileText, gradient: 'icon-gradient-pink' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 animate-in-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-900/20 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60 mb-2">
            <Zap className="h-3 w-3" />
            Reception Dashboard
          </div>
          <h1 className="text-2xl font-bold">
            Hello, <span className="text-gradient-orange">{user?.firstName}!</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} ·{' '}
            <span className="font-medium text-foreground">
              {todayAppointments.length} appointment{todayAppointments.length !== 1 ? 's' : ''} today
            </span>
          </p>
        </div>
        {/* Actions row: search + button stacked on mobile, inline on sm+ */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search appointments…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-full sm:w-[200px] rounded-xl h-11"
            />
          </div>
          <Button
            className="rounded-xl gap-2 h-11 w-full sm:w-auto"
            onClick={() => navigate(ROUTES.APPOINTMENT_CREATE)}
          >
            <Plus className="h-4 w-4" />
            New Appointment
          </Button>
        </div>
      </div>

      {/* Stats — 2-col on mobile, 4-col on lg */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Today's Appointments"
          value={metrics?.todayAppointments ?? todayAppointments.length}
          icon={Calendar}
          gradient="orange"
          delay={0}
        />
        <StatCard
          title="Total Patients"
          value={totalPatients}
          icon={Users}
          gradient="blue"
          delay={60}
        />
        <StatCard
          title="Pending"
          value={metrics?.pendingAppointments ?? 0}
          description="Need confirmation"
          icon={Clock}
          gradient="yellow"
          delay={120}
        />
        <StatCard
          title="Completed Today"
          value={metrics?.completedAppointments ?? 0}
          icon={FileText}
          gradient="green"
          delay={180}
        />
      </div>

      {/* Main grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Today's Appointments — 2 cols on lg */}
        <Card className="lg:col-span-2 animate-in-up delay-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Today's Schedule</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {filteredToday.length} appointment{filteredToday.length !== 1 ? 's' : ''}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl gap-1.5 text-xs"
                onClick={() => navigate(ROUTES.APPOINTMENTS)}
              >
                View all
                <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {todayLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : filteredToday.length === 0 ? (
              <EmptyState
                icon="calendar"
                title={search ? 'No matches' : 'No appointments today'}
                description={search ? `No results for "${search}"` : 'The schedule is clear for today.'}
                size="sm"
                action={{ label: 'Add Appointment', onClick: () => navigate(ROUTES.APPOINTMENT_CREATE) }}
              />
            ) : (
              <div className="space-y-2">
                {filteredToday.slice(0, 8).map((apt, idx) => {
                  const sc = statusConfig[apt.status] || statusConfig.PENDING
                  return (
                    <div
                      key={apt.id}
                      className={cn(
                        'group flex cursor-pointer items-center gap-3 rounded-xl border border-border/60 p-3.5',
                        'transition-all duration-200 hover:border-amber-300/60 hover:bg-amber-50/50 dark:hover:bg-amber-900/10 animate-in-up'
                      )}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      onClick={() => navigate(`/appointments/${apt.id}`)}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-800/60">
                        <Calendar className="h-4 w-4 text-amber-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {apt.patientName || '—'}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {apt.doctorName || 'Doctor'} · {apt.type.replace(/_/g, ' ')}
                        </p>
                        {/* Time shown inline on mobile */}
                        <p className="text-xs font-medium tabular-nums text-muted-foreground sm:hidden mt-0.5">
                          {to12HourTime(apt.startTime)} – {to12HourTime(apt.endTime)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right hidden sm:block">
                          <p className="text-sm font-semibold tabular-nums">{to12HourTime(apt.startTime)}</p>
                          <p className="text-xs text-muted-foreground">{to12HourTime(apt.endTime)}</p>
                        </div>
                        <div className={cn('h-2 w-2 rounded-full shrink-0', sc.dot)} />
                      </div>
                    </div>
                  )
                })}
                {filteredToday.length > 8 && (
                  <Button
                    variant="ghost"
                    className="w-full text-sm text-muted-foreground hover:text-foreground"
                    onClick={() => navigate(ROUTES.APPOINTMENTS)}
                  >
                    View {filteredToday.length - 8} more appointments →
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions — horizontal scroll chips on mobile, vertical list on lg */}
        <Card className="animate-in-up delay-300">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 lg:p-6 lg:pt-0">
            {/* Mobile: horizontal scroll chips */}
            <div className="flex overflow-x-auto gap-2 pb-2 lg:hidden">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.href)}
                  className={cn(
                    'flex-shrink-0 flex flex-col items-center gap-1 rounded-2xl border p-3 min-w-[80px] transition-all duration-200',
                    action.primary
                      ? 'bg-brand-gradient text-white border-transparent shadow-sm'
                      : 'border-border/60 hover:border-amber-300/60 hover:bg-amber-50/50 dark:hover:bg-amber-900/10'
                  )}
                >
                  <div className={cn(
                    'h-8 w-8 rounded-xl flex items-center justify-center',
                    action.primary ? 'bg-white/20' : action.gradient
                  )}>
                    <action.icon className="h-4 w-4 text-white" />
                  </div>
                  <span className={cn(
                    'text-[10px] font-medium leading-tight text-center',
                    action.primary ? 'text-white' : 'text-foreground'
                  )}>
                    {action.label}
                  </span>
                </button>
              ))}
            </div>
            {/* Desktop: vertical list */}
            <div className="hidden lg:flex flex-col gap-2">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.href)}
                  className={cn(
                    'w-full flex items-center gap-3 rounded-xl border p-3 text-sm font-medium text-left',
                    'transition-all duration-200 group',
                    action.primary
                      ? 'bg-brand-gradient text-white border-transparent shadow-sm hover:shadow-brand hover:-translate-y-0.5'
                      : 'border-border/60 hover:border-amber-300/60 hover:bg-amber-50/50 dark:hover:bg-amber-900/10 hover:text-amber-700 dark:hover:text-amber-400'
                  )}
                >
                  <div className={cn(
                    'h-7 w-7 shrink-0 rounded-lg flex items-center justify-center',
                    action.primary ? 'bg-white/20' : action.gradient
                  )}>
                    <action.icon className="h-3.5 w-3.5 text-white" />
                  </div>
                  {action.label}
                  {!action.primary && (
                    <ExternalLink className="ml-auto h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Confirmed */}
      <Card className="animate-in-up delay-400">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-success" />
                Upcoming Confirmed
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {filteredUpcoming.length} confirmed upcoming
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl gap-1.5 text-xs"
              onClick={() => navigate(ROUTES.APPOINTMENTS)}
            >
              View all
              <ExternalLink className="h-3 w-3" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {upcomingLoading ? (
            <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : filteredUpcoming.length === 0 ? (
            <EmptyState
              icon="calendar"
              title={search ? 'No upcoming matches' : 'No upcoming appointments'}
              size="sm"
            />
          ) : (
            <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {filteredUpcoming.map((apt, idx) => (
                <div
                  key={apt.id}
                  className={cn(
                    'group cursor-pointer rounded-xl border border-border/60 p-3',
                    'transition-all duration-200 hover:border-success/40 hover:bg-success/5 animate-in-up'
                  )}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  onClick={() => navigate(`/appointments/${apt.id}`)}
                >
                  <p className="font-semibold text-sm truncate group-hover:text-success transition-colors">
                    {apt.patientName || '—'}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{apt.doctorName || 'Doctor'}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium">{to12HourTime(apt.startTime)}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">{apt.date}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
