import { useState } from 'react'
import { useAuthStore } from '@/store'
import { useNavigate } from 'react-router-dom'
import { StatCard } from '@/components/data-display'
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from '@/components/ui'
import { DashboardSkeleton } from '@/components/feedback'
import { EmptyState } from '@/components/feedback'
import {
  Building2,
  Users,
  CalendarDays,
  Activity,
  Crown,
  AlertTriangle,
  Search,
  TrendingUp,
  Plus,
  ExternalLink,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
} from 'lucide-react'
import { useClinics } from '@/services/queries/useClinics'
import { useAdminUsers } from '@/services/queries/useAdminUsers'
import { ROUTES } from '@/constants'
import { cn } from '@/utils'

const statusConfig = {
  active: { label: 'Active', icon: CheckCircle, className: 'text-success bg-success/10 border-success/20' },
  suspended: { label: 'Suspended', icon: XCircle, className: 'text-danger bg-danger/10 border-danger/20' },
  trial: { label: 'Trial', icon: Clock, className: 'text-warning bg-warning/10 border-warning/20' },
}

export default function SuperAdminDashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const { data: clinicsData, isLoading: clinicsLoading } = useClinics({ limit: 100 })
  const { data: usersData, isLoading: usersLoading } = useAdminUsers({ limit: 100 })

  const clinics = clinicsData?.data || []
  const users = usersData?.data || []

  const totalClinics = clinicsData?.pagination?.total || clinics.length
  const totalUsers = usersData?.pagination?.total || users.length
  const activeClinics = clinics.filter((c) => c.isActive).length
  const suspendedClinics = clinics.filter((c) => !c.isActive).length
  const trialClinics = clinics.filter((c) => c.subscriptionPlan?.name?.toLowerCase() === 'trial').length

  const q = search.toLowerCase()
  const filteredClinics = q
    ? clinics.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.subscriptionPlan?.name?.toLowerCase().includes(q)
      )
    : clinics

  const isLoading = clinicsLoading || usersLoading

  if (isLoading) return <DashboardSkeleton />

  const getClinicStatus = (clinic: typeof clinics[0]) => {
    if (!clinic.isActive) return 'suspended'
    if (clinic.subscriptionPlan?.name?.toLowerCase() === 'trial') return 'trial'
    return 'active'
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 mb-2">
            <Sparkles className="h-3 w-3" />
            Super Admin Dashboard
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back, <span className="text-gradient">{user?.firstName}!</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Here's your complete platform overview for today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search clinics…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-[220px] rounded-xl"
            />
          </div>
          <Button
            className="rounded-xl gap-2"
            onClick={() => navigate(ROUTES.CLINIC_CREATE || '/clinics/new')}
          >
            <Plus className="h-4 w-4" />
            New Clinic
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total Clinics"
          value={totalClinics}
          icon={Building2}
          gradient="primary"
          delay={0}
        />
        <StatCard
          title="Active Clinics"
          value={activeClinics}
          icon={Crown}
          gradient="green"
          trend={{
            value: totalClinics > 0 ? Math.round((activeClinics / totalClinics) * 100) : 0,
            isPositive: true,
            label: 'active rate',
          }}
          delay={60}
        />
        <StatCard
          title="Trial Clinics"
          value={trialClinics}
          icon={Clock}
          gradient="orange"
          delay={120}
        />
        <StatCard
          title="Suspended"
          value={suspendedClinics}
          icon={AlertTriangle}
          gradient="red"
          trend={
            suspendedClinics > 0
              ? { value: Math.round((suspendedClinics / totalClinics) * 100), isPositive: false }
              : undefined
          }
          delay={180}
        />
        <StatCard
          title="Total Users"
          value={totalUsers}
          icon={Users}
          gradient="blue"
          delay={240}
        />
        <StatCard
          title="Appointments"
          value={totalClinics > 0 ? '—' : 0}
          icon={CalendarDays}
          description="All clinics"
          gradient="teal"
          delay={300}
        />
      </div>

      {/* Main content */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3 animate-in-up delay-200">
        {/* Recent Clinics — spans 2 cols */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Clinics</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {filteredClinics.length} of {totalClinics} shown
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl gap-1.5 text-xs"
                onClick={() => navigate(ROUTES.CLINICS)}
              >
                View all
                <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {filteredClinics.length === 0 ? (
              <EmptyState
                icon="inbox"
                title={search ? 'No clinics match' : 'No clinics yet'}
                description={search ? `No results for "${search}"` : 'Create your first clinic to get started.'}
                size="sm"
                action={!search ? { label: 'Add Clinic', onClick: () => navigate('/clinics/new') } : undefined}
              />
            ) : (
              <div className="space-y-2">
                {filteredClinics.slice(0, 8).map((clinic, idx) => {
                  const status = getClinicStatus(clinic)
                  const sc = statusConfig[status]
                  const StatusIcon = sc.icon
                  return (
                    <div
                      key={clinic.id}
                      className={cn(
                        'group flex items-center justify-between rounded-xl border border-border/60 p-3.5',
                        'cursor-pointer transition-all duration-200 hover:border-primary/30 hover:bg-accent/40',
                        'animate-in-up'
                      )}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      onClick={() => navigate(`${ROUTES.CLINICS}/${clinic.id}`)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient">
                          <Building2 className="h-4 w-4 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                            {clinic.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {clinic.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 ml-3">
                        {clinic.subscriptionPlan?.name && (
                          <span className="hidden sm:block text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-lg">
                            {clinic.subscriptionPlan.name}
                          </span>
                        )}
                        <span className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium',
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

        {/* Platform summary */}
        <div className="flex flex-col gap-4">
          {/* Quick stats */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Platform Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-0 divide-y divide-border/60">
              {[
                { label: 'Active rate', value: `${totalClinics > 0 ? Math.round((activeClinics / totalClinics) * 100) : 0}%`, color: 'text-success' },
                { label: 'Trial clinics', value: trialClinics, color: 'text-warning' },
                { label: 'Suspended', value: suspendedClinics, color: 'text-danger' },
                { label: 'Total users', value: totalUsers, color: 'text-primary' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between py-2.5">
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <span className={cn('text-sm font-bold', row.color)}>{row.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'Manage Clinics', href: ROUTES.CLINICS, gradient: 'icon-gradient-primary' },
                { label: 'Manage Users', href: ROUTES.ADMIN_USERS, gradient: 'icon-gradient-blue' },
                { label: 'Subscriptions', href: ROUTES.CLINIC_SUBSCRIPTIONS, gradient: 'icon-gradient-violet' },
                { label: 'Audit Logs', href: ROUTES.AUDIT_LOGS, gradient: 'icon-gradient-teal' },
                { label: 'System Settings', href: ROUTES.SYSTEM_SETTINGS, gradient: 'icon-gradient-orange' },
              ].map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.href)}
                  className="w-full flex items-center gap-3 rounded-xl border border-border/60 p-3 text-sm font-medium text-left transition-all hover:border-primary/30 hover:bg-accent/40 hover:text-primary group"
                >
                  <div className={cn('h-7 w-7 shrink-0 rounded-lg flex items-center justify-center', action.gradient)}>
                    <Activity className="h-3.5 w-3.5 text-white" />
                  </div>
                  {action.label}
                  <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
