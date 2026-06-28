import { useState } from 'react'
import { useAuthStore } from '@/store'
import { useNavigate } from 'react-router-dom'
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
  Search,
  ExternalLink,
  User,
  Stethoscope,
  HeartPulse,
} from 'lucide-react'
import { cn } from '@/utils'
import type { AppointmentStatus } from '@/types'

const statusMap: Record<AppointmentStatus, string> = {
  CONFIRMED: 'bg-success/10 text-success border-success/20',
  COMPLETED: 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50',
  CANCELLED: 'bg-danger/10 text-danger border-danger/20',
  PENDING: 'bg-warning/10 text-warning border-warning/20',
  NO_SHOW: 'bg-muted text-muted-foreground border-border',
}

export default function DoctorDashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const { data: metrics, isLoading: metricsLoading } = useClinicDashboardMetrics()
  const { data: appointmentsData, isLoading: aptsLoading } = useAppointments({
    doctorId: user?.id,
    limit: 10,
    status: 'CONFIRMED',
  })
  const { data: patientsData, isLoading: patientsLoading } = usePatients({ limit: 6 })

  const appointments = appointmentsData?.data || []
  const patients = patientsData?.data || []

  const todayStr = new Date().toISOString().split('T')[0]
  const todaysAppointments = appointments.filter((a) => a.date === todayStr)

  const q = search.toLowerCase()
  const filteredAppointments = q
    ? todaysAppointments.filter(
        (a) =>
          a.patientName?.toLowerCase().includes(q) ||
          a.type?.toLowerCase().includes(q) ||
          a.serviceName?.toLowerCase().includes(q)
      )
    : todaysAppointments

  const filteredPatients = q
    ? patients.filter(
        (p) => p.name?.toLowerCase().includes(q) || p.mobile?.toLowerCase().includes(q)
      )
    : patients

  const isLoading = metricsLoading || aptsLoading

  if (isLoading) return <DashboardSkeleton />

  const formatTime = (time: string) => {
    if (!time) return '—'
    const [h, m] = time.split(':').map(Number)
    const suffix = h >= 12 ? 'PM' : 'AM'
    const hr = h % 12 || 12
    return `${hr}:${m.toString().padStart(2, '0')} ${suffix}`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60 mb-2">
            <HeartPulse className="h-3 w-3" />
            Doctor Dashboard
          </div>
          <h1 className="text-2xl font-bold">
            Good day, <span className="text-gradient-green">Dr. {user?.firstName}!</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} ·{' '}
            <span className="font-medium text-foreground">
              {todaysAppointments.length} appointment{todaysAppointments.length !== 1 ? 's' : ''} today
            </span>
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search patients or appointments…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-[240px] rounded-xl"
          />
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Today's Appointments"
          value={metrics?.todayAppointments ?? todaysAppointments.length}
          icon={Calendar}
          gradient="green"
          delay={0}
        />
        <StatCard
          title="Total Patients"
          value={metrics?.totalPatients ?? 0}
          description="This month"
          icon={Users}
          gradient="blue"
          delay={60}
        />
        <StatCard
          title="Pending"
          value={metrics?.pendingAppointments ?? 0}
          description="Confirmations needed"
          icon={Clock}
          gradient="orange"
          delay={120}
        />
        <StatCard
          title="Completed"
          value={metrics?.completedAppointments ?? 0}
          description="This week"
          icon={FileText}
          gradient="teal"
          delay={180}
        />
      </div>

      {/* Main content */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-5">
        {/* Today's Schedule — 3 cols */}
        <Card className="lg:col-span-3 animate-in-up delay-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-500" />
                  Today's Schedule
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {filteredAppointments.length} confirmed appointment{filteredAppointments.length !== 1 ? 's' : ''}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl gap-1.5 text-xs"
                onClick={() => navigate(ROUTES.DOCTOR_APPOINTMENTS)}
              >
                View all
                <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {filteredAppointments.length === 0 ? (
              <EmptyState
                icon="calendar"
                title={search ? 'No matches found' : 'Schedule is clear'}
                description={search ? `No appointments match "${search}"` : 'You have no appointments scheduled for today.'}
                size="sm"
              />
            ) : (
              <div className="space-y-2">
                {filteredAppointments.map((apt, idx) => (
                  <div
                    key={apt.id}
                    className={cn(
                      'group flex cursor-pointer items-center gap-3 rounded-xl border border-border/60 p-3.5',
                      'transition-all duration-200 hover:border-emerald-300/60 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 animate-in-up'
                    )}
                    style={{ animationDelay: `${idx * 40}ms` }}
                    onClick={() => navigate(`${ROUTES.APPOINTMENTS}/${apt.id}`)}
                  >
                    {/* Time column */}
                    <div className="shrink-0 w-[64px] text-center">
                      <span className="text-sm font-bold tabular-nums">{formatTime(apt.startTime)}</span>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {formatTime(apt.endTime)}
                      </div>
                    </div>

                    {/* Divider */}
                    <div className="w-px h-10 bg-border/60 shrink-0" />

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        {apt.patientName || `Patient ${apt.patientId?.slice(0, 8)}`}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {apt.type.replace(/_/g, ' ')}{apt.serviceName ? ` · ${apt.serviceName}` : ''}
                      </p>
                    </div>

                    <span className={cn(
                      'shrink-0 inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-medium',
                      statusMap[apt.status]
                    )}>
                      {apt.status.charAt(0) + apt.status.slice(1).toLowerCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Patients — 2 cols */}
        <Card className="lg:col-span-2 animate-in-up delay-300">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-500" />
                  Recent Patients
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {filteredPatients.length} patient{filteredPatients.length !== 1 ? 's' : ''}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl gap-1.5 text-xs"
                onClick={() => navigate(ROUTES.PATIENTS)}
              >
                View all
                <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {patientsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : filteredPatients.length === 0 ? (
              <EmptyState
                icon="user"
                title={search ? 'No patients match' : 'No patients yet'}
                size="sm"
              />
            ) : (
              <div className="space-y-2">
                {filteredPatients.slice(0, 5).map((patient, idx) => (
                  <div
                    key={patient.id}
                    className={cn(
                      'group flex cursor-pointer items-center gap-3 rounded-xl border border-border/60 p-3',
                      'transition-all duration-200 hover:border-blue-300/60 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 animate-in-up'
                    )}
                    style={{ animationDelay: `${idx * 40}ms` }}
                    onClick={() => navigate(`${ROUTES.PATIENTS}/${patient.id}`)}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-xs font-bold text-white">
                      {patient.name?.[0]?.toUpperCase() || <User className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {patient.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{patient.mobile || 'No phone'}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Navigation */}
      <Card className="animate-in-up delay-400">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quick Navigation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'View Calendar', href: ROUTES.CALENDAR, icon: Calendar, gradient: 'icon-gradient-green' },
              { label: 'Availability', href: user?.id ? `${ROUTES.AVAILABILITY}/${user.id}` : ROUTES.AVAILABILITY, icon: Clock, gradient: 'icon-gradient-teal' },
              { label: 'All Appointments', href: ROUTES.DOCTOR_APPOINTMENTS, icon: Stethoscope, gradient: 'icon-gradient-blue' },
              { label: 'Patient Records', href: ROUTES.PATIENTS, icon: FileText, gradient: 'icon-gradient-primary' },
            ].map((action) => (
              <button
                key={action.label}
                onClick={() => navigate(action.href)}
                className="flex items-center gap-3 rounded-xl border border-border/60 p-3 text-sm font-medium text-left transition-all hover:border-emerald-300/60 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10 hover:text-emerald-700 dark:hover:text-emerald-400 group"
              >
                <div className={cn('h-8 w-8 shrink-0 rounded-xl flex items-center justify-center', action.gradient)}>
                  <action.icon className="h-4 w-4 text-white" />
                </div>
                {action.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
