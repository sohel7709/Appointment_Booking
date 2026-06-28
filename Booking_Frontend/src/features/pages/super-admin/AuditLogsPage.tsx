import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuditLogs, useAuditLogById } from '@/services/queries/useAuditLogs'
import { QUERY_KEYS } from '@/constants'
import {
  Card, CardContent, CardHeader, CardTitle,
  Badge,
  Button,
  Input,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
  Skeleton,
} from '@/components/ui'
import type { AuditLog, ActionCategory } from '@/types'
import {
  Shield, Users, Building2, CreditCard, Calendar, UserCog, Settings,
  Search, RefreshCw, Eye, AlertTriangle, WifiOff, Lock,
  ChevronLeft, ChevronRight, Activity, LogIn,
} from 'lucide-react'
import { cn } from '@/utils'

// ─── Constants (aligned with backend ActionCategory enum) ─────────────────────

const ACTION_TYPES: { value: string; label: string }[] = [
  { value: 'ALL', label: 'All Actions' },
  { value: 'CLINIC', label: 'Clinic' },
  { value: 'USER', label: 'User' },
  { value: 'SUBSCRIPTION', label: 'Subscription' },
  { value: 'SECURITY', label: 'Security' },
  { value: 'APPOINTMENT', label: 'Appointment' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'SYSTEM', label: 'System' },
]

const ENTITY_TYPES = [
  { value: 'ALL', label: 'All Entities' },
  { value: 'CLINIC', label: 'Clinic' },
  { value: 'USER', label: 'User' },
  { value: 'APPOINTMENT', label: 'Appointment' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'SUBSCRIPTION', label: 'Subscription' },
  { value: 'SETTING', label: 'Setting' },
]

const ROLES = [
  { value: 'ALL', label: 'All Roles' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'CLINIC_ADMIN', label: 'Clinic Admin' },
  { value: 'DOCTOR', label: 'Doctor' },
  { value: 'RECEPTIONIST', label: 'Receptionist' },
  { value: 'PATIENT', label: 'Patient' },
]

const PAGE_SIZES = [10, 20, 50, 100]

// Backend action events grouped by category (for badge detection)
const CATEGORY_PREFIXES: Record<ActionCategory, string[]> = {
  CLINIC:       ['CLINIC_'],
  USER:         ['USER_', 'PASSWORD_', 'ROLE_'],
  SECURITY:     ['LOGIN_', 'LOGOUT', 'ACCOUNT_LOCKED', 'JWT_'],
  SUBSCRIPTION: ['PLAN_', 'TRIAL_', 'SUBSCRIPTION_'],
  APPOINTMENT:  ['APPOINTMENT_'],
  STAFF:        ['DOCTOR_', 'RECEPTIONIST_', 'STAFF_'],
  SYSTEM:       ['SYSTEM_', 'WHATSAPP_', 'EMAIL_'],
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  } catch {
    return dateStr
  }
}

function detectCategory(actionType: string): ActionCategory {
  const upper = (actionType || '').toUpperCase()
  for (const [category, prefixes] of Object.entries(CATEGORY_PREFIXES)) {
    if (prefixes.some((p) => upper.startsWith(p) || upper === p.replace('_', ''))) {
      return category as ActionCategory
    }
  }
  return 'SYSTEM'
}

// ─── ActionBadge ──────────────────────────────────────────────────────────────

const CATEGORY_CONFIG: Record<ActionCategory, { label: string; className: string; icon: React.ElementType }> = {
  CLINIC:       { label: 'Clinic',       className: 'bg-blue-100 text-blue-700 border-blue-200',      icon: Building2 },
  USER:         { label: 'User',         className: 'bg-green-100 text-green-700 border-green-200',    icon: Users },
  SECURITY:     { label: 'Security',     className: 'bg-red-100 text-red-700 border-red-200',          icon: Shield },
  SUBSCRIPTION: { label: 'Subscription', className: 'bg-purple-100 text-purple-700 border-purple-200', icon: CreditCard },
  APPOINTMENT:  { label: 'Appointment',  className: 'bg-cyan-100 text-cyan-700 border-cyan-200',       icon: Calendar },
  STAFF:        { label: 'Staff',        className: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: UserCog },
  SYSTEM:       { label: 'System',       className: 'bg-orange-100 text-orange-700 border-orange-200', icon: Settings },
}

function ActionBadge({ actionType }: { actionType: string }) {
  const category = detectCategory(actionType)
  const config = CATEGORY_CONFIG[category]
  const Icon = config.icon
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', config.className)}>
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  )
}

// ─── RoleBadge ────────────────────────────────────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  CLINIC_ADMIN: 'Clinic Admin',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  PATIENT: 'Patient',
  // lowercase fallback
  super_admin: 'Super Admin',
  clinic_admin: 'Clinic Admin',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  patient: 'Patient',
}

function RoleBadge({ role }: { role?: string }) {
  if (!role) return <span className="text-muted-foreground text-xs">—</span>
  return (
    <Badge variant="outline" className="text-xs">
      {ROLE_LABELS[role] || role.replace(/_/g, ' ')}
    </Badge>
  )
}

// ─── Stats Cards ──────────────────────────────────────────────────────────────

interface StatsCardsProps {
  total: number
  logs: AuditLog[]
  isLoading: boolean
}

function StatsCards({ total, logs, isLoading }: StatsCardsProps) {
  const failedLogins = logs.filter((l) => l.actionType === 'LOGIN_FAILED').length
  const clinicEvents = logs.filter((l) => detectCategory(l.actionType) === 'CLINIC').length
  const userEvents   = logs.filter((l) => detectCategory(l.actionType) === 'USER').length
  const systemEvents = logs.filter((l) => detectCategory(l.actionType) === 'SYSTEM').length

  const cards = [
    { label: 'Total Logs',    value: total,        icon: Activity,  color: 'text-primary' },
    { label: 'Failed Logins', value: failedLogins, icon: LogIn,     color: 'text-red-600' },
    { label: 'Clinic Events', value: clinicEvents, icon: Building2, color: 'text-blue-600' },
    { label: 'User Events',   value: userEvents,   icon: Users,     color: 'text-green-600' },
    { label: 'System Events', value: systemEvents, icon: Settings,  color: 'text-orange-600' },
  ]

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-3 w-24 mb-3" />
              <Skeleton className="h-7 w-12" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <Card key={card.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <Icon className={cn('h-4 w-4', card.color)} />
              </div>
              <p className="text-2xl font-bold">{card.value.toLocaleString()}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// ─── Filters ──────────────────────────────────────────────────────────────────

interface Filters {
  search: string
  dateFrom: string
  dateTo: string
  actionType: string   // maps to backend `actionType` filter (category-level)
  entityType: string
  userRole: string
}

const DEFAULT_FILTERS: Filters = {
  search: '',
  dateFrom: '',
  dateTo: '',
  actionType: 'ALL',
  entityType: 'ALL',
  userRole: 'ALL',
}

interface FiltersProps {
  filters: Filters
  onChange: (key: keyof Filters, value: string) => void
  onReset: () => void
}

function AuditLogFilters({ filters, onChange, onReset }: FiltersProps) {
  const hasActive =
    filters.search ||
    filters.dateFrom ||
    filters.dateTo ||
    (filters.actionType && filters.actionType !== 'ALL') ||
    (filters.entityType && filters.entityType !== 'ALL') ||
    (filters.userRole && filters.userRole !== 'ALL')

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Filters</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {/* Free-text search (clinicName, userName, description, entityId) */}
          <div className="relative xl:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search user, clinic, description…"
              value={filters.search}
              onChange={(e) => onChange('search', e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Date range — maps to dateFrom / dateTo */}
          <Input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onChange('dateFrom', e.target.value)}
            className="text-sm"
          />
          <Input
            type="date"
            value={filters.dateTo}
            min={filters.dateFrom}
            onChange={(e) => onChange('dateTo', e.target.value)}
            className="text-sm"
          />

          {/* Action category (CLINIC, USER, SECURITY …) */}
          <Select value={filters.actionType} onValueChange={(v) => onChange('actionType', v)}>
            <SelectTrigger><SelectValue placeholder="Action Type" /></SelectTrigger>
            <SelectContent>
              {ACTION_TYPES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Entity type */}
          <Select value={filters.entityType} onValueChange={(v) => onChange('entityType', v)}>
            <SelectTrigger><SelectValue placeholder="Entity Type" /></SelectTrigger>
            <SelectContent>
              {ENTITY_TYPES.map((e) => (
                <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Role */}
          <Select value={filters.userRole} onValueChange={(v) => onChange('userRole', v)}>
            <SelectTrigger><SelectValue placeholder="Role" /></SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasActive && (
          <div className="mt-3 flex justify-end">
            <Button variant="ghost" size="sm" onClick={onReset} className="h-7 text-xs text-muted-foreground">
              Clear all filters
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Detail Drawer ────────────────────────────────────────────────────────────

function DrawerField({ label, value, mono, className }: {
  label: string
  value: React.ReactNode
  mono?: boolean
  className?: string
}) {
  return (
    <div>
      <p className="mb-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className={cn('text-sm', mono && 'font-mono text-xs', className)}>{value ?? '—'}</div>
    </div>
  )
}

function AuditLogDrawer({ logId, onClose }: { logId: string | null; onClose: () => void }) {
  const { data: log, isLoading } = useAuditLogById(logId)

  return (
    <Sheet open={!!logId} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Audit Log Detail</SheetTitle>
          <SheetDescription>Full details for this audit event</SheetDescription>
        </SheetHeader>

        {isLoading ? (
          <div className="mt-6 space-y-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="h-3 w-20 mb-1" />
                <Skeleton className="h-5 w-full" />
              </div>
            ))}
          </div>
        ) : log ? (
          <div className="mt-6 space-y-5 divide-y">
            {/* Identity */}
            <div className="space-y-4 pb-4">
              <DrawerField label="Audit ID"  value={log.id}   mono />
              <DrawerField label="Timestamp" value={formatDate(log.createdAt)} />
              <DrawerField label="Clinic"    value={log.clinicName || log.clinicId} />
              <DrawerField label="User"      value={log.userName || log.userId} />
              <DrawerField label="Role"      value={<RoleBadge role={log.userRole} />} />
            </div>

            {/* Event */}
            <div className="space-y-4 py-4">
              <DrawerField label="Action Type" value={
                <div className="flex items-center gap-2">
                  <ActionBadge actionType={log.actionType} />
                  <span className="font-mono text-xs">{log.actionType}</span>
                </div>
              } />
              <DrawerField label="Entity Type"  value={log.entityType} />
              <DrawerField label="Entity ID"    value={log.entityId} mono />
              <DrawerField label="Description"  value={log.description} />
            </div>

            {/* Network */}
            <div className="space-y-4 py-4">
              <DrawerField label="IP Address" value={log.ipAddress} mono />
              <DrawerField label="User Agent" value={log.userAgent} className="text-xs break-all" />
            </div>

            {/* Metadata */}
            {log.metadata && Object.keys(log.metadata).length > 0 && (
              <div className="pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Metadata</p>
                <pre className="rounded-md bg-muted p-3 text-xs overflow-x-auto whitespace-pre-wrap break-all">
                  {JSON.stringify(log.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-12 text-center text-muted-foreground">
            <AlertTriangle className="mx-auto mb-2 h-8 w-8" />
            <p>Log not found</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

// ─── Table ────────────────────────────────────────────────────────────────────

interface TableProps {
  logs: AuditLog[]
  isLoading: boolean
  page: number
  limit: number
  total: number
  onPageChange: (p: number) => void
  onLimitChange: (l: number) => void
  onRowClick: (id: string) => void
}

function AuditLogTable({ logs, isLoading, page, limit, total, onPageChange, onLimitChange, onRowClick }: TableProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit))

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-4 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }

  if (logs.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <Activity className="mx-auto mb-3 h-10 w-10 text-muted-foreground opacity-40" />
          <p className="font-medium">No audit logs found</p>
          <p className="mt-1 text-sm text-muted-foreground">Try adjusting your filters or date range</p>
        </CardContent>
      </Card>
    )
  }

  const headers = [
    'Timestamp', 'Clinic', 'User', 'Role',
    'Action Type', 'Entity Type', 'Description', 'IP Address', '',
  ]

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40">
              <tr>
                {headers.map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="cursor-pointer transition-colors hover:bg-muted/30"
                  onClick={() => onRowClick(log.id)}
                >
                  {/* Timestamp — backend field: createdAt */}
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                    {formatDate(log.createdAt)}
                  </td>
                  {/* Clinic — backend fields: clinicName, clinicId */}
                  <td className="px-4 py-3 whitespace-nowrap text-xs">
                    {log.clinicName || log.clinicId
                      ? <span className="font-medium">{log.clinicName || log.clinicId?.slice(0, 8)}</span>
                      : <span className="text-muted-foreground">—</span>}
                  </td>
                  {/* User — backend field: userName */}
                  <td className="px-4 py-3 whitespace-nowrap font-medium">
                    {log.userName || log.userId?.slice(0, 8) || '—'}
                  </td>
                  {/* Role — backend field: userRole */}
                  <td className="px-4 py-3">
                    <RoleBadge role={log.userRole} />
                  </td>
                  {/* Action category badge — derived from actionType */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <ActionBadge actionType={log.actionType} />
                  </td>
                  {/* Entity type — backend field: entityType */}
                  <td className="px-4 py-3 whitespace-nowrap text-xs capitalize">
                    {(log.entityType || '—').replace(/_/g, ' ')}
                  </td>
                  {/* Description */}
                  <td className="px-4 py-3 max-w-[200px]">
                    <p className="truncate text-xs text-muted-foreground">
                      {log.description || log.actionType?.replace(/_/g, ' ') || '—'}
                    </p>
                  </td>
                  {/* IP — backend field: ipAddress */}
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">
                    {log.ipAddress || '—'}
                  </td>
                  {/* Actions */}
                  <td className="px-4 py-3">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      onClick={(e) => { e.stopPropagation(); onRowClick(log.id) }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Rows per page:</span>
            <Select value={String(limit)} onValueChange={(v) => { onLimitChange(Number(v)); onPageChange(1) }}>
              <SelectTrigger className="h-8 w-16"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((s) => <SelectItem key={s} value={String(s)}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">
              {total === 0 ? '0' : `${Math.min((page - 1) * limit + 1, total)}–${Math.min(page * limit, total)}`}
              {' '}of {total.toLocaleString()}
            </span>
            <div className="flex gap-1">
              <Button size="sm" variant="outline" className="h-8 w-8 p-0" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" className="h-8 w-8 p-0" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Error States ─────────────────────────────────────────────────────────────

function ErrorState({ error }: { error: Error }) {
  const status = (error as any)?.response?.status
  if (status === 401 || status === 403) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <Lock className="mx-auto mb-3 h-10 w-10 text-destructive opacity-60" />
          <p className="font-medium text-destructive">Unauthorized</p>
          <p className="mt-1 text-sm text-muted-foreground">Only Super Admins can access audit logs.</p>
        </CardContent>
      </Card>
    )
  }
  if (!navigator.onLine) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <WifiOff className="mx-auto mb-3 h-10 w-10 text-muted-foreground opacity-60" />
          <p className="font-medium">Network Error</p>
          <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
        </CardContent>
      </Card>
    )
  }
  return (
    <Card>
      <CardContent className="py-16 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-destructive opacity-60" />
        <p className="font-medium text-destructive">Failed to load audit logs</p>
        <p className="mt-1 text-sm text-muted-foreground">{error.message || 'An unexpected error occurred.'}</p>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AuditLogsPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Build backend query params — only include non-empty / non-ALL values
  const queryParams = {
    page,
    limit,
    search:     filters.search || undefined,
    dateFrom:   filters.dateFrom || undefined,
    dateTo:     filters.dateTo || undefined,
    actionType: filters.actionType !== 'ALL' ? filters.actionType : undefined,
    entityType: filters.entityType !== 'ALL' ? filters.entityType : undefined,
    userRole:   filters.userRole !== 'ALL' ? filters.userRole : undefined,
  }

  const { data, isLoading, error } = useAuditLogs(queryParams)

  const handleFilterChange = useCallback((key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }, [])

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setPage(1)
  }, [])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUDIT_LOGS })
    setIsRefreshing(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Audit Logs</h2>
          <p className="text-muted-foreground">Track all platform-wide activities and security events</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing || isLoading}
          className="shrink-0 gap-2"
        >
          <RefreshCw className={cn('h-4 w-4', (isRefreshing || isLoading) && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Stats — derived from current page data; total from pagination */}
      <StatsCards logs={data?.data ?? []} total={data?.pagination?.total ?? 0} isLoading={isLoading} />

      {/* Filters */}
      <AuditLogFilters filters={filters} onChange={handleFilterChange} onReset={handleReset} />

      {/* Table / Error */}
      {error ? (
        <ErrorState error={error as Error} />
      ) : (
        <AuditLogTable
          logs={data?.data ?? []}
          isLoading={isLoading}
          page={page}
          limit={limit}
          total={data?.pagination?.total ?? 0}
          onPageChange={setPage}
          onLimitChange={setLimit}
          onRowClick={setSelectedLogId}
        />
      )}

      {/* Detail Drawer */}
      <AuditLogDrawer logId={selectedLogId} onClose={() => setSelectedLogId(null)} />
    </div>
  )
}
