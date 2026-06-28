import { useState } from 'react'
import { useAuthStore } from '@/store'
import { useNavigate } from 'react-router-dom'
import { StatCard } from '@/components/data-display'
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from '@/components/ui'
import { DashboardSkeleton } from '@/components/feedback'
import { EmptyState } from '@/components/feedback'
import { RecentActivityWidget } from '@/features/components/RecentActivityWidget'
import {
  Calendar,
  Users,
  Clock,
  BarChart3,
  Search,
  ExternalLink,
  Sparkles,
  Plus,
  CheckCircle,
  XCircle,
  AlertCircle,
  UserCog,
  Stethoscope,
} from 'lucide-react'
import { useClinicDashboardMetrics } from '@/services/queries/useDashboard'
import { useAppointments } from '@/services/queries/useAppointments'
import { ROUTES } from '@/constants'
import { to12HourTime } from '@/utils/date'
import { formatCurrency } from '@/utils/currency'
import { cn } from '@/utils'
import type { AppointmentStatus } from '@/types'

const today = new Date().toISOString().split('T')[0]

const statusConfig: Record<AppointmentStatus, { label: string; icon: typeof CheckCircle; className: string }> = {
  CONFIRMED: { label: 'Confirmed', icon: CheckCircle, className: 'text-success bg-success/10 border-success/20' },
  COMPLETED: { label: 'Completed', icon: CheckCircle, className: 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800/50' },
  CANCELLED: { label: 'Cancelled', icon: XCircle, className: 'text-danger bg-danger/10 border-danger/20' },
  PENDING: { label: 'Pending', icon: AlertCircle, className: 'text-warning bg-warning/10 border-warning/20' },
  NO_SHOW: { label: 'No Show', icon: XCircle, className: 'text-muted-foreground bg-muted border-border' },
}

export default function ClinicAdminDashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const { data: metrics, isLoading } = useClinicDashboardMetrics()
  const { data: todayData, isLoading: aptsLoading } = useAppointments({ date: today, limit: 20 })

  const todayAppointments = todayData?.data ?? []
  const q = search.toLowerCase()
  const filteredAppointments = q
    ? todayAppointments.filter(
        (a) =>
          a.patientName?.toLowerCase().includes(q) ||
          a.doctorName?.toLowerCase().includes(q) ||
          a.type?.toLowerCase().includes(q)
      )
    : todayAppointments


  if (isLoading) return <DashboardSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 dark:bg-sky-900/20 px-3 py-1 text-xs font-semibold text-sky-600 dark:text-sky-400 border border-sky-200/60 dark:border-sky-800/60 mb-2">
            <Sparkles className="h-3 w-3" />
            Clinic Dashboard
          </div>
          <h1 className="text-2xl font-bold">
            Welcome back, <span className="text-gradient-blue">{user?.firstName}!</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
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
          <Button className="rounded-xl gap-2" onClick={() => navigate(ROUTES.APPOINTMENTS)}>
            <Plus className="h-4 w-4" />
            New Appointment
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Today's Appointments"
          value={metrics?.todayAppointments ?? 0}
          description={`${metrics?.pendingAppointments ?? 0} pending`}
          icon={Calendar}
          gradient="primary"
          delay={0}
        />
        <StatCard
          title="Total Patients"
          value={metrics?.totalPatients ?? 0}
          icon={Users}
          gradient="blue"
          delay={60}
        />
        <StatCard
          title="Total Doctors"
          value={metrics?.totalDoctors ?? 0}
          icon={Stethoscope}
          gradient="green"
          delay={120}
        />
        <StatCard
          title="Today's Revenue"
          value={formatCurrency(metrics?.todaysRevenue ?? 0)}
          description={`${metrics?.upcomingAppointments ?? 0} upcoming`}
          icon={BarChart3}
          gradient="orange"
          delay={180}
        />
      </div>

      {/* Main content grid */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {/* Today's Appointments */}
        <Card className="lg:col-span-2 animate-in-up delay-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Today's Appointments</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {filteredAppointments.length} appointment{filteredAppointments.length !== 1 ? 's' : ''} scheduled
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
            {aptsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : filteredAppointments.length === 0 ? (
              <EmptyState
                icon="calendar"
                title={search ? 'No matches' : 'No appointments today'}
                description={search ? `No results for "${search}"` : "Today's schedule is clear."}
                size="sm"
              />
            ) : (
              <div className="space-y-2">
                {filteredAppointments.slice(0, 8).map((apt, idx) => {
                  const sc = statusConfig[apt.status] || statusConfig.PENDING
                  const StatusIcon = sc.icon
                  return (
                    <div
                      key={apt.id}
                      className={cn(
                        'group flex cursor-pointer items-center justify-between rounded-xl border border-border/60 p-3.5',
                        'transition-all duration-200 hover:border-primary/30 hover:bg-accent/40 animate-in-up'
                      )}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      onClick={() => navigate(`/appointments/${apt.id}`)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-900/20 border border-sky-200/60 dark:border-sky-800/60">
                          <Calendar className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                            {apt.patientName || '—'}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {apt.doctorName || 'Doctor'} · {apt.type.replace(/_/g, ' ')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 ml-3">
                        <span className="text-sm font-semibold tabular-nums">
                          {to12HourTime(apt.startTime)}
                        </span>
                        <span className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-medium hidden sm:inline-flex',
                          sc.className
                        )}>
                          <StatusIcon className="h-3 w-3" />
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

        {/* Right column */}
        <div className="flex flex-col gap-4">
          {/* Performance */}
          <Card className="animate-in-up delay-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0 divide-y divide-border/60">
              {[
                { label: 'Scheduled', value: metrics?.todayAppointments ?? 0, color: 'text-primary' },
                { label: 'Completed', value: metrics?.completedAppointments ?? 0, color: 'text-success' },
                { label: 'Pending', value: metrics?.pendingAppointments ?? 0, color: 'text-warning' },
                { label: 'Cancelled', value: metrics?.cancelledAppointments ?? 0, color: 'text-danger' },
                { label: 'Upcoming', value: metrics?.upcomingAppointments ?? 0, color: 'text-blue-600 dark:text-blue-400' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between py-2.5">
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <span className={cn('text-sm font-bold tabular-nums', row.color)}>{row.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="animate-in-up delay-400">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'Manage Staff', href: ROUTES.STAFF, icon: UserCog, gradient: 'icon-gradient-blue' },
                { label: 'Services', href: ROUTES.CLINIC_SERVICES, icon: Stethoscope, gradient: 'icon-gradient-green' },
                { label: 'Availability', href: ROUTES.AVAILABILITY, icon: Clock, gradient: 'icon-gradient-orange' },
                { label: 'Settings', href: ROUTES.SETTINGS, icon: BarChart3, gradient: 'icon-gradient-primary' },
              ].map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.href)}
                  className="w-full flex items-center gap-3 rounded-xl border border-border/60 p-2.5 text-sm font-medium text-left transition-all hover:border-primary/30 hover:bg-accent/40 hover:text-primary group"
                >
                  <div className={cn('h-7 w-7 shrink-0 rounded-lg flex items-center justify-center', action.gradient)}>
                    <action.icon className="h-3.5 w-3.5 text-white" />
                  </div>
                  {action.label}
                  <ExternalLink className="ml-auto h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="animate-in-up delay-400">
        <RecentActivityWidget />
      </div>
    </div>
  )
}
