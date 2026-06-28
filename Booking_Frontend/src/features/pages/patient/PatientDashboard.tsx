import { useState } from 'react'
import { useAuthStore } from '@/store'
import { useNavigate } from 'react-router-dom'
import { StatCard } from '@/components/data-display'
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from '@/components/ui'
import { DashboardSkeleton } from '@/components/feedback'
import { EmptyState } from '@/components/feedback'
import { useAppointments } from '@/services/queries/useAppointments'
import { ROUTES } from '@/constants'
import { to12HourTime } from '@/utils/date'
import {
  Calendar,
  Users,
  Clock,
  FileText,
  Search,
  ExternalLink,
  HeartPulse,
  Plus,
  Stethoscope,
  Star,
  Activity,
} from 'lucide-react'
import { cn } from '@/utils'
import type { AppointmentStatus } from '@/types'

function formatDate(dateStr: string): string {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return dateStr
  }
}

const statusConfig: Record<AppointmentStatus, { label: string; className: string; dot: string }> = {
  CONFIRMED: { label: 'Confirmed', className: 'text-success bg-success/10 border-success/20', dot: 'bg-success' },
  COMPLETED: { label: 'Completed', className: 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50', dot: 'bg-blue-500' },
  CANCELLED: { label: 'Cancelled', className: 'text-danger bg-danger/10 border-danger/20', dot: 'bg-danger' },
  PENDING: { label: 'Pending', className: 'text-warning bg-warning/10 border-warning/20', dot: 'bg-warning' },
  NO_SHOW: { label: 'No Show', className: 'text-muted-foreground bg-muted border-border', dot: 'bg-muted-foreground' },
}

export default function PatientDashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const { data: appointmentsData, isLoading } = useAppointments({
    patientId: user?.id,
    limit: 10,
  })

  const appointments = appointmentsData?.data || []
  const upcomingAppointments = appointments.filter((a) => a.status !== 'CANCELLED' && a.status !== 'COMPLETED')
  const completedAppointments = appointments.filter((a) => a.status === 'COMPLETED')
  const totalVisits = appointmentsData?.pagination?.total || appointments.length
  const nextAppointment = upcomingAppointments.length > 0 ? upcomingAppointments[0] : null

  const q = search.toLowerCase()
  const filteredAppointments = q
    ? appointments.filter(
        (a) =>
          a.serviceName?.toLowerCase().includes(q) ||
          a.doctorName?.toLowerCase().includes(q) ||
          a.type?.toLowerCase().includes(q) ||
          a.status?.toLowerCase().includes(q)
      )
    : appointments

  if (isLoading) return <DashboardSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-violet-50 dark:bg-violet-900/20 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-400 border border-violet-200/60 dark:border-violet-800/60 mb-2">
            <HeartPulse className="h-3 w-3" />
            Patient Portal
          </div>
          <h1 className="text-2xl font-bold">
            Hello, <span className="text-gradient">{user?.firstName}!</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {nextAppointment
              ? `Your next appointment is on ${formatDate(nextAppointment.date)}`
              : 'No upcoming appointments scheduled'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search appointments…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-[200px] rounded-xl"
            />
          </div>
          <Button className="rounded-xl gap-2">
            <Plus className="h-4 w-4" />
            Book Appointment
          </Button>
        </div>
      </div>

      {/* Next Appointment Banner */}
      {nextAppointment && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 p-5 animate-in-up delay-100">
          <div className="absolute inset-0 bg-dots opacity-10" />
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/5 blur-2xl" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="text-white">
              <p className="text-xs font-semibold text-white/70 uppercase tracking-wide mb-1">Next Appointment</p>
              <h3 className="text-base sm:text-xl font-bold">
                {nextAppointment.serviceName || nextAppointment.type.replace(/_/g, ' ')}
              </h3>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2 text-xs sm:text-sm text-white/80">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDate(nextAppointment.date)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {to12HourTime(nextAppointment.startTime)}
                </span>
                {nextAppointment.doctorName && (
                  <span className="flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5" />
                    Dr. {nextAppointment.doctorName}
                  </span>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              className="shrink-0 rounded-xl border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              onClick={() => navigate(`${ROUTES.APPOINTMENTS}/${nextAppointment.id}`)}
            >
              View Details
            </Button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Upcoming"
          value={upcomingAppointments.length}
          description="Appointments"
          icon={Calendar}
          gradient="primary"
          delay={0}
        />
        <StatCard
          title="Total Visits"
          value={totalVisits}
          description="All time"
          icon={Activity}
          gradient="blue"
          delay={60}
        />
        <StatCard
          title="Next Appointment"
          value={nextAppointment ? formatDate(nextAppointment.date) : '—'}
          description={nextAppointment ? to12HourTime(nextAppointment.startTime) : 'None scheduled'}
          icon={Clock}
          gradient="teal"
          delay={120}
        />
        <StatCard
          title="Completed"
          value={completedAppointments.length}
          description="All time"
          icon={FileText}
          gradient="green"
          delay={180}
        />
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {/* Appointment History */}
        <Card className="lg:col-span-2 animate-in-up delay-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Appointment History</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {filteredAppointments.length} record{filteredAppointments.length !== 1 ? 's' : ''}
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
            {filteredAppointments.length === 0 ? (
              <EmptyState
                icon="calendar"
                title={search ? 'No matches' : 'No appointments yet'}
                description={search ? `No results for "${search}"` : 'Book your first appointment to get started.'}
                size="sm"
                action={{ label: 'Book Now', onClick: () => {} }}
              />
            ) : (
              <div className="space-y-2">
                {filteredAppointments.slice(0, 6).map((apt, idx) => {
                  const sc = statusConfig[apt.status] || statusConfig.PENDING
                  return (
                    <div
                      key={apt.id}
                      className={cn(
                        'group flex cursor-pointer items-center gap-3 rounded-xl border border-border/60 p-3.5',
                        'transition-all duration-200 hover:border-primary/30 hover:bg-accent/40 animate-in-up'
                      )}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      onClick={() => navigate(`${ROUTES.APPOINTMENTS}/${apt.id}`)}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500">
                        <Stethoscope className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                          {apt.serviceName || apt.type.replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {apt.doctorName ? `Dr. ${apt.doctorName}` : '—'}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <p className="text-xs font-medium">{formatDate(apt.date)}</p>
                        <span className={cn(
                          'inline-flex items-center rounded-lg border px-2 py-0.5 text-[10px] font-semibold',
                          sc.className
                        )}>
                          {sc.label}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions & Health Card */}
        <div className="flex flex-col gap-4">
          {/* Health Card */}
          <Card className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 border-violet-200/60 dark:border-violet-800/60 animate-in-up delay-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-violet-700 dark:text-violet-300">
                <HeartPulse className="h-4 w-4" />
                Your Health Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/60 dark:bg-white/5 p-3 border border-violet-200/40 dark:border-violet-800/40 text-center">
                  <p className="text-2xl font-bold text-violet-700 dark:text-violet-300">{upcomingAppointments.length}</p>
                  <p className="text-xs text-violet-600/70 dark:text-violet-400/70 mt-0.5">Upcoming</p>
                </div>
                <div className="rounded-xl bg-white/60 dark:bg-white/5 p-3 border border-violet-200/40 dark:border-violet-800/40 text-center">
                  <p className="text-2xl font-bold text-violet-700 dark:text-violet-300">{completedAppointments.length}</p>
                  <p className="text-xs text-violet-600/70 dark:text-violet-400/70 mt-0.5">Completed</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/60 dark:bg-white/5 p-3 border border-violet-200/40 dark:border-violet-800/40">
                <Star className="h-4 w-4 text-amber-400 fill-amber-400 shrink-0" />
                <p className="text-xs text-violet-700 dark:text-violet-300 font-medium">
                  Regular check-ups keep you healthy!
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="animate-in-up delay-400">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'Book Appointment', gradient: 'icon-gradient-primary', icon: Plus, primary: true },
                { label: 'View Records', gradient: 'icon-gradient-blue', icon: FileText, primary: false, href: ROUTES.APPOINTMENTS },
                { label: 'Update Profile', gradient: 'icon-gradient-teal', icon: Users, primary: false, href: '/profile' },
              ].map((action) => (
                <button
                  key={action.label}
                  onClick={() => action.href && navigate(action.href)}
                  className={cn(
                    'w-full flex items-center gap-3 rounded-xl border p-3 text-sm font-medium text-left',
                    'transition-all duration-200 group',
                    action.primary
                      ? 'bg-brand-gradient text-white border-transparent shadow-sm hover:shadow-brand hover:-translate-y-0.5'
                      : 'border-border/60 hover:border-primary/30 hover:bg-accent/40 hover:text-primary'
                  )}
                >
                  <div className={cn(
                    'h-7 w-7 shrink-0 rounded-lg flex items-center justify-center',
                    action.primary ? 'bg-white/20' : action.gradient
                  )}>
                    <action.icon className="h-3.5 w-3.5 text-white" />
                  </div>
                  {action.label}
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
