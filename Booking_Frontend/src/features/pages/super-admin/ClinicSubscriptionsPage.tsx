import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { useClinics, useActivateClinic, useSuspendClinic } from '@/services/queries/useClinics'
import {
  useSubscriptionPlans,
  useAssignPlanToClinic,
  useExtendClinicTrial,
  useCancelClinicSubscription,
} from '@/services/queries/useSubscriptions'
import { DataTable, Column, SearchBar, FilterDropdown, PlanBadge } from '@/components/data-display'
import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { Skeleton, ConfirmDialog } from '@/components/feedback'
import { toast } from 'sonner'
import {
  Building2,
  Crown,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Sparkles,
  RefreshCw,
  Play,
  Pause,
  ExternalLink,
  CreditCard,
} from 'lucide-react'
import { cn } from '@/utils'
import type { Clinic } from '@/types'

const statusFilterOptions = [
  { value: 'active', label: 'Active' },
  { value: 'trial', label: 'Trial' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'expired', label: 'Expired' },
]

type ClinicStatus = 'active' | 'trial' | 'suspended'

const statusConfig: Record<ClinicStatus, { label: string; icon: typeof CheckCircle; className: string }> = {
  active: { label: 'Active', icon: CheckCircle, className: 'text-success bg-success/10 border-success/20' },
  suspended: { label: 'Suspended', icon: XCircle, className: 'text-danger bg-danger/10 border-danger/20' },
  trial: { label: 'Trial', icon: Clock, className: 'text-warning bg-warning/10 border-warning/20' },
}

function getClinicStatus(clinic: Clinic): ClinicStatus {
  const s = String((clinic as any).status || '').toLowerCase()
  if (s === 'suspended' || !clinic.isActive) return 'suspended'
  if (s === 'trial' || clinic.subscriptionPlan?.name?.toLowerCase() === 'trial') return 'trial'
  return 'active'
}

interface AssignPlanDialogProps {
  clinic: Clinic | null
  open: boolean
  onClose: () => void
  plans: { id: string; name: string; price: number }[]
  onAssign: (clinicId: string, planId: string) => Promise<void>
  isLoading: boolean
}

function AssignPlanDialog({ clinic, open, onClose, plans, onAssign, isLoading }: AssignPlanDialogProps) {
  const [selectedPlanId, setSelectedPlanId] = useState('')

  const handleAssign = async () => {
    if (!clinic || !selectedPlanId) return
    await onAssign(clinic.id, selectedPlanId)
    setSelectedPlanId('')
  }

  return (
    <Dialog open={open} onOpenChange={() => { if (!isLoading) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-primary" />
            Assign Subscription Plan
          </DialogTitle>
        </DialogHeader>

        {clinic && (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-accent/30 p-3">
              <div className="h-9 w-9 rounded-xl bg-brand-gradient flex items-center justify-center shrink-0">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{clinic.name}</p>
                <p className="text-xs text-muted-foreground truncate">{clinic.email}</p>
              </div>
              {clinic.subscriptionPlan?.name && (
                <PlanBadge name={clinic.subscriptionPlan.name} className="shrink-0 ml-auto" />
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Select New Plan</Label>
              <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Choose a plan..." />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      <div className="flex items-center gap-2">
                        <Crown className="h-3.5 w-3.5 text-primary" />
                        {p.name}
                        <span className="text-muted-foreground text-xs">₹{p.price}/mo</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-xl" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            className="rounded-xl gap-2"
            onClick={handleAssign}
            disabled={!selectedPlanId || isLoading}
          >
            {isLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
            Assign Plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface ExtendTrialDialogProps {
  clinic: Clinic | null
  open: boolean
  onClose: () => void
  onExtend: (clinicId: string, days: number) => Promise<void>
  isLoading: boolean
}

function ExtendTrialDialog({ clinic, open, onClose, onExtend, isLoading }: ExtendTrialDialogProps) {
  const [days, setDays] = useState(14)

  const handleExtend = async () => {
    if (!clinic) return
    await onExtend(clinic.id, days)
  }

  return (
    <Dialog open={open} onOpenChange={() => { if (!isLoading) onClose() }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-warning" />
            Extend Trial Period
          </DialogTitle>
        </DialogHeader>

        {clinic && (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Extend the trial for <span className="font-semibold text-foreground">{clinic.name}</span>.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="days">Additional Days</Label>
              <Input
                id="days"
                type="number"
                min={1}
                max={365}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="rounded-xl w-36"
              />
              <p className="text-xs text-muted-foreground">Days to add to the current trial period.</p>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-xl" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            className="rounded-xl gap-2"
            onClick={handleExtend}
            disabled={!days || isLoading}
          >
            {isLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
            Extend Trial
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function ClinicSubscriptionsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [limit] = useState(10)

  const [assignDialog, setAssignDialog] = useState<{ open: boolean; clinic: Clinic | null }>({ open: false, clinic: null })
  const [extendDialog, setExtendDialog] = useState<{ open: boolean; clinic: Clinic | null }>({ open: false, clinic: null })
  const [cancelDialog, setCancelDialog] = useState<{ open: boolean; clinic: Clinic | null }>({ open: false, clinic: null })
  const [suspendDialog, setSuspendDialog] = useState<{ open: boolean; clinic: Clinic | null }>({ open: false, clinic: null })
  const [activateDialog, setActivateDialog] = useState<{ open: boolean; clinic: Clinic | null }>({ open: false, clinic: null })

  const { data, isLoading } = useClinics({
    page,
    limit,
    search: search || undefined,
    status: statusFilter !== 'all' ? statusFilter.toUpperCase() : undefined,
  })

  const { data: plansData } = useSubscriptionPlans({ limit: 100 })

  const assignPlan = useAssignPlanToClinic()
  const extendTrial = useExtendClinicTrial()
  const cancelSub = useCancelClinicSubscription()
  const activateClinic = useActivateClinic()
  const suspendClinic = useSuspendClinic()

  const clinics = data?.data || []
  const activePlans = plansData?.data?.filter((p) => p.isActive) ?? []

  const totalClinics = data?.pagination?.total ?? 0
  const activeClinics = clinics.filter((c) => getClinicStatus(c) === 'active').length
  const trialClinics = clinics.filter((c) => getClinicStatus(c) === 'trial').length
  const suspendedClinics = clinics.filter((c) => getClinicStatus(c) === 'suspended').length

  const handleAssign = async (clinicId: string, planId: string) => {
    try {
      await assignPlan.mutateAsync({ clinicId, planId })
      toast.success('Subscription plan assigned successfully')
      setAssignDialog({ open: false, clinic: null })
    } catch {
      toast.error('Failed to assign plan')
    }
  }

  const handleExtend = async (clinicId: string, days: number) => {
    try {
      await extendTrial.mutateAsync({ clinicId, days })
      toast.success(`Trial extended by ${days} days`)
      setExtendDialog({ open: false, clinic: null })
    } catch {
      toast.error('Failed to extend trial')
    }
  }

  const handleCancel = async () => {
    if (!cancelDialog.clinic) return
    try {
      await cancelSub.mutateAsync(cancelDialog.clinic.id)
      toast.success('Subscription cancelled')
      setCancelDialog({ open: false, clinic: null })
    } catch {
      toast.error('Failed to cancel subscription')
    }
  }

  const handleActivate = async () => {
    if (!activateDialog.clinic) return
    try {
      await activateClinic.mutateAsync(activateDialog.clinic.id)
      toast.success('Clinic activated')
      setActivateDialog({ open: false, clinic: null })
    } catch {
      toast.error('Failed to activate clinic')
    }
  }

  const handleSuspend = async () => {
    if (!suspendDialog.clinic) return
    try {
      await suspendClinic.mutateAsync(suspendDialog.clinic.id)
      toast.success('Clinic suspended')
      setSuspendDialog({ open: false, clinic: null })
    } catch {
      toast.error('Failed to suspend clinic')
    }
  }

  const columns: Column<Clinic>[] = [
    {
      key: 'name',
      header: 'Clinic',
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-brand-gradient flex items-center justify-center shrink-0">
            <Building2 className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <p
              className="font-semibold text-sm cursor-pointer hover:text-primary transition-colors truncate"
              onClick={() => navigate(`${ROUTES.CLINIC_DETAIL}/${row.id}`)}
            >
              {row.name}
            </p>
            <p className="text-xs text-muted-foreground truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'subscriptionPlan',
      header: 'Plan',
      cell: (row) => (
        <PlanBadge name={row.subscriptionPlan?.name || 'No Plan'} />
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      cell: (row) => {
        const status = getClinicStatus(row)
        const sc = statusConfig[status]
        const StatusIcon = sc.icon
        return (
          <span className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium', sc.className)}>
            <StatusIcon className="h-3 w-3" />
            {sc.label}
          </span>
        )
      },
    },
    {
      key: 'createdAt',
      header: 'Member Since',
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      cell: (row) => {
        const status = getClinicStatus(row)
        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-lg gap-1 text-xs h-7 px-2"
              onClick={() => setAssignDialog({ open: true, clinic: row })}
            >
              <Crown className="h-3 w-3" />
              Plan
            </Button>
            {status === 'trial' && (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-lg gap-1 text-xs h-7 px-2"
                onClick={() => setExtendDialog({ open: true, clinic: row })}
              >
                <Clock className="h-3 w-3" />
                Extend
              </Button>
            )}
            {status === 'active' || status === 'trial' ? (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-lg gap-1 text-xs h-7 px-2 text-danger hover:bg-danger/10"
                onClick={() => setSuspendDialog({ open: true, clinic: row })}
              >
                <Pause className="h-3 w-3" />
                Suspend
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-lg gap-1 text-xs h-7 px-2 text-success hover:bg-success/10"
                onClick={() => setActivateDialog({ open: true, clinic: row })}
              >
                <Play className="h-3 w-3" />
                Activate
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => navigate(`${ROUTES.CLINIC_DETAIL}/${row.id}`)}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-in-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 mb-2">
            <Sparkles className="h-3 w-3" />
            Clinic Subscriptions
          </div>
          <h1 className="text-2xl font-bold text-foreground">Subscription Management</h1>
          <p className="text-muted-foreground text-sm mt-1">
            View and manage subscription plans for all clinics.
          </p>
        </div>
        <Button
          variant="outline"
          className="rounded-xl gap-2"
          onClick={() => navigate(ROUTES.SUBSCRIPTION_PLANS)}
        >
          <CreditCard className="h-4 w-4" />
          Manage Plans
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-in-up">
        {[
          { label: 'Total Clinics', value: totalClinics, icon: Building2, color: 'from-indigo-500 to-violet-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
          { label: 'Active', value: activeClinics, icon: CheckCircle, color: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'On Trial', value: trialClinics, icon: Clock, color: 'from-amber-500 to-orange-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
          { label: 'Suspended', value: suspendedClinics, icon: AlertTriangle, color: 'from-red-500 to-rose-600', bg: 'bg-red-50 dark:bg-red-900/20' },
        ].map((stat, i) => (
          <Card key={stat.label} className={cn('border-border/60', stat.bg)} style={{ animationDelay: `${i * 60}ms` }}>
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

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={(v) => { setSearch(v); setPage(1) }}
          placeholder="Search by clinic name or email..."
          className="max-w-sm"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={(v) => { setStatusFilter(v); setPage(1) }}
          options={statusFilterOptions}
          placeholder="All Status"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <DataTable
          data={clinics}
          columns={columns}
          page={page}
          limit={limit}
          total={data?.pagination?.total}
          onPageChange={setPage}
          emptyMessage="No clinics found"
        />
      )}

      {/* Assign Plan Dialog */}
      <AssignPlanDialog
        clinic={assignDialog.clinic}
        open={assignDialog.open}
        onClose={() => setAssignDialog({ open: false, clinic: null })}
        plans={activePlans.map((p) => ({ id: p.id, name: p.name, price: p.price }))}
        onAssign={handleAssign}
        isLoading={assignPlan.isPending}
      />

      {/* Extend Trial Dialog */}
      <ExtendTrialDialog
        clinic={extendDialog.clinic}
        open={extendDialog.open}
        onClose={() => setExtendDialog({ open: false, clinic: null })}
        onExtend={handleExtend}
        isLoading={extendTrial.isPending}
      />

      {/* Cancel Subscription Dialog */}
      <ConfirmDialog
        open={cancelDialog.open}
        onOpenChange={(open) => setCancelDialog({ open, clinic: cancelDialog.clinic })}
        title="Cancel Subscription"
        description={`Are you sure you want to cancel the subscription for ${cancelDialog.clinic?.name}? The clinic will lose access to paid features at the end of the billing period.`}
        confirmText="Cancel Subscription"
        variant="destructive"
        isLoading={cancelSub.isPending}
        onConfirm={handleCancel}
      />

      {/* Suspend Dialog */}
      <ConfirmDialog
        open={suspendDialog.open}
        onOpenChange={(open) => setSuspendDialog({ open, clinic: suspendDialog.clinic })}
        title="Suspend Clinic"
        description={`Suspending ${suspendDialog.clinic?.name} will immediately restrict all access for the clinic and its users.`}
        confirmText="Suspend"
        variant="destructive"
        isLoading={suspendClinic.isPending}
        onConfirm={handleSuspend}
      />

      {/* Activate Dialog */}
      <ConfirmDialog
        open={activateDialog.open}
        onOpenChange={(open) => setActivateDialog({ open, clinic: activateDialog.clinic })}
        title="Activate Clinic"
        description={`Activating ${activateDialog.clinic?.name} will restore full access for the clinic.`}
        confirmText="Activate"
        isLoading={activateClinic.isPending}
        onConfirm={handleActivate}
      />
    </div>
  )
}
