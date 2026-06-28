import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import {
  useSubscriptionPlans,
  useDeleteSubscriptionPlan,
  useToggleSubscriptionPlan,
} from '@/services/queries/useSubscriptions'
import { DataTable, Column, SearchBar } from '@/components/data-display'
import { Button, Badge, Card, CardContent } from '@/components/ui'
import { Skeleton, ConfirmDialog } from '@/components/feedback'
import { toast } from 'sonner'
import {
  Plus,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  CreditCard,
  Users,
  CalendarDays,
  CheckCircle2,
  Sparkles,
  Crown,
  Building2,
} from 'lucide-react'
import { cn } from '@/utils'
import type { SubscriptionPlan } from '@/types'

const BILLING_CYCLE_LABELS: Record<string, string> = {
  monthly:       'mo',
  quarterly:     'qtr',
  semi_annually: '6 mo',
  yearly:        'yr',
}

function billingLabel(cycle: string | undefined): string {
  return BILLING_CYCLE_LABELS[cycle ?? ''] ?? (cycle ?? 'mo')
}

const planColorMap: Record<string, { ring: string; bg: string; icon: string }> = {
  free:       { ring: 'border-slate-200 dark:border-slate-700',   bg: 'bg-slate-50 dark:bg-slate-900/40',    icon: 'from-slate-400 to-slate-600' },
  basic:      { ring: 'border-blue-200 dark:border-blue-800',     bg: 'bg-blue-50 dark:bg-blue-900/20',      icon: 'from-blue-500 to-blue-700' },
  premium:    { ring: 'border-violet-200 dark:border-violet-800', bg: 'bg-violet-50 dark:bg-violet-900/20',  icon: 'from-violet-500 to-violet-700' },
  enterprise: { ring: 'border-amber-200 dark:border-amber-800',   bg: 'bg-amber-50 dark:bg-amber-900/20',   icon: 'from-amber-500 to-amber-600' },
  trial:      { ring: 'border-green-200 dark:border-green-800',   bg: 'bg-green-50 dark:bg-green-900/20',   icon: 'from-green-500 to-emerald-600' },
}

function getPlanColors(name: string) {
  return planColorMap[name.toLowerCase()] ?? planColorMap.basic
}

function PlanCard({ plan, onEdit, onDelete, onToggle }: {
  plan: SubscriptionPlan
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}) {
  const colors = getPlanColors(plan.name)
  return (
    <Card className={cn('relative overflow-hidden border transition-all duration-200 hover:shadow-md', colors.ring, colors.bg)}>
      <CardContent className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="flex items-center gap-3">
            <div className={cn('h-10 w-10 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0', colors.icon)}>
              <Crown className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground">{plan.name}</h3>
              <p className="text-xs text-muted-foreground line-clamp-1">{plan.description}</p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              'shrink-0 text-xs font-semibold',
              plan.isActive
                ? 'border-success/30 text-success bg-success/10'
                : 'border-danger/30 text-danger bg-danger/10'
            )}
          >
            {plan.isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>

        {/* Price */}
        <div className="mb-4">
          <span className="text-3xl font-extrabold text-foreground">
            ₹{plan.price}
          </span>
          <span className="text-sm text-muted-foreground ml-1">
            / {billingLabel(plan.billingCycle)}
          </span>
          {plan.trialDays > 0 && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {plan.trialDays}-day free trial included
            </p>
          )}
        </div>

        {/* Limits */}
        <div className="flex items-center gap-4 mb-4 text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            <span>{plan.maxDoctors === -1 ? 'Unlimited' : plan.maxDoctors} doctors</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5" />
            <span>{plan.maxAppointmentsPerMonth === -1 ? 'Unlimited' : plan.maxAppointmentsPerMonth} appts/mo</span>
          </div>
        </div>

        {/* Features */}
        {plan.features.length > 0 && (
          <ul className="space-y-1 mb-5">
            {plan.features.slice(0, 4).map((f) => (
              <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                {f}
              </li>
            ))}
            {plan.features.length > 4 && (
              <li className="text-xs text-muted-foreground pl-5">+{plan.features.length - 4} more</li>
            )}
          </ul>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-border/40">
          <Button size="sm" variant="outline" className="flex-1 gap-1.5 rounded-lg text-xs" onClick={onEdit}>
            <Edit className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1 gap-1.5 rounded-lg text-xs"
            onClick={onToggle}
          >
            {plan.isActive
              ? <><ToggleRight className="h-3.5 w-3.5 text-success" />Deactivate</>
              : <><ToggleLeft className="h-3.5 w-3.5 text-muted-foreground" />Activate</>
            }
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="rounded-lg text-danger hover:bg-danger/10 hover:text-danger"
            onClick={onDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default function SubscriptionPlansPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'grid' | 'table'>('grid')
  const [limit] = useState(20)

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; plan: SubscriptionPlan | null }>({
    open: false,
    plan: null,
  })
  const [toggleDialog, setToggleDialog] = useState<{ open: boolean; plan: SubscriptionPlan | null }>({
    open: false,
    plan: null,
  })

  const { data, isLoading } = useSubscriptionPlans({ page, limit, search: search || undefined })
  const deletePlan = useDeleteSubscriptionPlan()
  const togglePlan = useToggleSubscriptionPlan()

  const plans = data?.data || []
  const activePlans = plans.filter((p) => p.isActive).length

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.plan) return
    try {
      await deletePlan.mutateAsync(deleteDialog.plan.id)
      toast.success(`Plan "${deleteDialog.plan.name}" deleted`)
      setDeleteDialog({ open: false, plan: null })
    } catch {
      toast.error('Failed to delete plan')
    }
  }

  const handleToggleConfirm = async () => {
    if (!toggleDialog.plan) return
    try {
      await togglePlan.mutateAsync(toggleDialog.plan.id)
      toast.success(`Plan "${toggleDialog.plan.name}" ${toggleDialog.plan.isActive ? 'deactivated' : 'activated'}`)
      setToggleDialog({ open: false, plan: null })
    } catch {
      toast.error('Failed to update plan')
    }
  }

  const tableColumns: Column<SubscriptionPlan>[] = [
    {
      key: 'name',
      header: 'Plan Name',
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className={cn('h-8 w-8 rounded-lg bg-gradient-to-br flex items-center justify-center', getPlanColors(row.name).icon)}>
            <Crown className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm">{row.name}</p>
            <p className="text-xs text-muted-foreground">{row.description}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      cell: (row) => (
        <div>
          <span className="font-bold">₹{row.price}</span>
          <span className="text-xs text-muted-foreground ml-1">/ {billingLabel(row.billingCycle)}</span>
        </div>
      ),
    },
    {
      key: 'maxDoctors',
      header: 'Doctors',
      cell: (row) => <span className="text-sm">{row.maxDoctors === -1 ? 'Unlimited' : row.maxDoctors}</span>,
    },
    {
      key: 'maxAppointmentsPerMonth',
      header: 'Appts/mo',
      cell: (row) => <span className="text-sm">{row.maxAppointmentsPerMonth === -1 ? 'Unlimited' : row.maxAppointmentsPerMonth}</span>,
    },
    {
      key: 'trialDays',
      header: 'Trial',
      cell: (row) => <span className="text-sm text-muted-foreground">{row.trialDays > 0 ? `${row.trialDays} days` : '—'}</span>,
    },
    {
      key: 'isActive',
      header: 'Status',
      cell: (row) => (
        <Badge
          variant="outline"
          className={cn(
            'text-xs font-semibold',
            row.isActive ? 'border-success/30 text-success bg-success/10' : 'border-danger/30 text-danger bg-danger/10'
          )}
        >
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => navigate(`${ROUTES.SUBSCRIPTION_PLAN_EDIT}/${row.id}`)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setToggleDialog({ open: true, plan: row })}
          >
            {row.isActive
              ? <ToggleRight className="h-4 w-4 text-success" />
              : <ToggleLeft className="h-4 w-4 text-muted-foreground" />
            }
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-danger hover:bg-danger/10"
            onClick={() => setDeleteDialog({ open: true, plan: row })}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-violet-50 dark:bg-violet-900/20 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-400 border border-violet-200/60 dark:border-violet-800/60 mb-2">
            <Sparkles className="h-3 w-3" />
            Subscription Plans
          </div>
          <h1 className="text-2xl font-bold text-foreground">Plan Management</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Create and manage subscription plans available to clinics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-border overflow-hidden">
            <button
              onClick={() => setView('grid')}
              className={cn('px-3 py-1.5 text-xs font-medium transition-colors', view === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent')}
            >
              Cards
            </button>
            <button
              onClick={() => setView('table')}
              className={cn('px-3 py-1.5 text-xs font-medium transition-colors', view === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent')}
            >
              Table
            </button>
          </div>
          <Button className="rounded-xl gap-2" onClick={() => navigate(ROUTES.SUBSCRIPTION_PLAN_CREATE)}>
            <Plus className="h-4 w-4" />
            New Plan
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-3 animate-in-up">
        {[
          {
            label: 'Total Plans',
            value: data?.pagination?.total ?? plans.length,
            icon: CreditCard,
            color: 'from-violet-500 to-violet-700',
            bg: 'bg-violet-50 dark:bg-violet-900/20',
          },
          {
            label: 'Active Plans',
            value: activePlans,
            icon: CheckCircle2,
            color: 'from-emerald-500 to-teal-600',
            bg: 'bg-emerald-50 dark:bg-emerald-900/20',
          },
          {
            label: 'Price Range',
            value: plans.length ? `₹${Math.min(...plans.map(p => p.price))} – ₹${Math.max(...plans.map(p => p.price))}` : '—',
            icon: Building2,
            color: 'from-amber-500 to-orange-600',
            bg: 'bg-amber-50 dark:bg-amber-900/20',
          },
        ].map((stat, i) => (
          <Card key={stat.label} className={cn('border-border/60', stat.bg)} style={{ animationDelay: `${i * 80}ms` }}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className={cn('h-10 w-10 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0', stat.color)}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-bold text-foreground">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <SearchBar
          value={search}
          onChange={(v) => { setSearch(v); setPage(1) }}
          placeholder="Search plans..."
          className="max-w-sm"
        />
      </div>

      {/* Content */}
      {isLoading ? (
        <div className={cn(view === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3')}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan, idx) => (
            <div key={plan.id} className="animate-in-up" style={{ animationDelay: `${idx * 60}ms` }}>
              <PlanCard
                plan={plan}
                onEdit={() => navigate(`${ROUTES.SUBSCRIPTION_PLAN_EDIT}/${plan.id}`)}
                onDelete={() => setDeleteDialog({ open: true, plan })}
                onToggle={() => setToggleDialog({ open: true, plan })}
              />
            </div>
          ))}
          {plans.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
              <div className="h-16 w-16 rounded-2xl bg-violet-50 dark:bg-violet-900/20 flex items-center justify-center mb-4">
                <CreditCard className="h-8 w-8 text-violet-400" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">No plans yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Create your first subscription plan to get started.</p>
              <Button className="gap-2 rounded-xl" onClick={() => navigate(ROUTES.SUBSCRIPTION_PLAN_CREATE)}>
                <Plus className="h-4 w-4" />
                Create Plan
              </Button>
            </div>
          )}
        </div>
      ) : (
        <DataTable
          data={plans}
          columns={tableColumns}
          page={page}
          limit={limit}
          total={data?.pagination?.total}
          onPageChange={setPage}
          emptyMessage="No subscription plans found"
        />
      )}

      {/* Delete Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, plan: deleteDialog.plan })}
        title="Delete Plan"
        description={`Are you sure you want to delete the "${deleteDialog.plan?.name}" plan? This action cannot be undone. Clinics currently on this plan will not be affected immediately.`}
        confirmText="Delete"
        variant="destructive"
        isLoading={deletePlan.isPending}
        onConfirm={handleDeleteConfirm}
      />

      {/* Toggle Dialog */}
      <ConfirmDialog
        open={toggleDialog.open}
        onOpenChange={(open) => setToggleDialog({ open, plan: toggleDialog.plan })}
        title={toggleDialog.plan?.isActive ? 'Deactivate Plan' : 'Activate Plan'}
        description={
          toggleDialog.plan?.isActive
            ? `Deactivating "${toggleDialog.plan?.name}" will hide it from new clinic sign-ups. Existing subscribers are not affected.`
            : `Activating "${toggleDialog.plan?.name}" will make it available to clinics.`
        }
        confirmText={toggleDialog.plan?.isActive ? 'Deactivate' : 'Activate'}
        variant={toggleDialog.plan?.isActive ? 'destructive' : 'default'}
        isLoading={togglePlan.isPending}
        onConfirm={handleToggleConfirm}
      />
    </div>
  )
}
