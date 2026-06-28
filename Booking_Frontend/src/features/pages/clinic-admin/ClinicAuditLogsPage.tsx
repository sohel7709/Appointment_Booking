import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useClinicAuditLogs, useClinicAuditLogById } from '@/services/queries/useClinicAuditLogs'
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
import type { AuditLog } from '@/types'
import {
  Calendar, Users, UserCog, Bell, Stethoscope, Clock, FileText,
  Search, RefreshCw, Eye, AlertTriangle, WifiOff,
  ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown,
  Activity,
} from 'lucide-react'
import { cn } from '@/utils'

// ─── Action categories (Clinic Admin scope) ───────────────────────────────────

type ClinicActionCategory =
  | 'APPOINTMENT'
  | 'PATIENT'
  | 'CONSULTATION'
  | 'FOLLOWUP'
  | 'STAFF'
  | 'AVAILABILITY'
  | 'NOTIFICATION'

const ACTION_TYPES = [
  { value: 'ALL',          label: 'All Actions' },
  { value: 'APPOINTMENT',  label: 'Appointment' },
  { value: 'PATIENT',      label: 'Patient' },
  { value: 'CONSULTATION', label: 'Consultation' },
  { value: 'FOLLOWUP',     label: 'Follow-up' },
  { value: 'STAFF',        label: 'Staff' },
  { value: 'AVAILABILITY', label: 'Availability' },
  { value: 'NOTIFICATION', label: 'Notification' },
]

const ROLES = [
  { value: 'ALL',          label: 'All Roles' },
  { value: 'CLINIC_ADMIN', label: 'Clinic Admin' },
  { value: 'DOCTOR',       label: 'Doctor' },
  { value: 'RECEPTIONIST', label: 'Receptionist' },
]

const PAGE_SIZES = [10, 20, 50, 100]

// ─── Category config ──────────────────────────────────────────────────────────

const CATEGORY_CONFIG: Record<ClinicActionCategory, { label: string; className: string; icon: React.ElementType }> = {
  APPOINTMENT:  { label: 'Appointment',  className: 'bg-blue-100 text-blue-700 border-blue-200',      icon: Calendar },
  PATIENT:      { label: 'Patient',      className: 'bg-green-100 text-green-700 border-green-200',    icon: Users },
  CONSULTATION: { label: 'Consultation', className: 'bg-purple-100 text-purple-700 border-purple-200', icon: Stethoscope },
  FOLLOWUP:     { label: 'Follow-up',    className: 'bg-cyan-100 text-cyan-700 border-cyan-200',       icon: FileText },
  STAFF:        { label: 'Staff',        className: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: UserCog },
  AVAILABILITY: { label: 'Availability', className: 'bg-orange-100 text-orange-700 border-orange-200', icon: Clock },
  NOTIFICATION: { label: 'Notification', className: 'bg-pink-100 text-pink-700 border-pink-200',       icon: Bell },
}

const CATEGORY_PREFIXES: Record<ClinicActionCategory, string[]> = {
  APPOINTMENT:  ['APPOINTMENT_'],
  PATIENT:      ['PATIENT_'],
  CONSULTATION: ['CONSULTATION_', 'CONSULT_'],
  FOLLOWUP:     ['FOLLOWUP_', 'FOLLOW_UP_'],
  STAFF:        ['STAFF_', 'DOCTOR_', 'RECEPTIONIST_'],
  AVAILABILITY: ['AVAILABILITY_', 'LEAVE_', 'HOLIDAY_', 'SCHEDULE_'],
  NOTIFICATION: ['NOTIFICATION_', 'NOTIFY_'],
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function detectCategory(actionType: string): ClinicActionCategory {
  const upper = (actionType || '').toUpperCase()
  for (const [cat, prefixes] of Object.entries(CATEGORY_PREFIXES)) {
    if (prefixes.some((p) => upper.startsWith(p))) return cat as ClinicActionCategory
  }
  return 'APPOINTMENT'
}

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

// ─── ActionBadge ──────────────────────────────────────────────────────────────

export function ClinicActionBadge({ actionType }: { actionType: string }) {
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
  CLINIC_ADMIN: 'Clinic Admin', clinic_admin: 'Clinic Admin',
  DOCTOR: 'Doctor',             doctor: 'Doctor',
  RECEPTIONIST: 'Receptionist', receptionist: 'Receptionist',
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

interface StatsCardsProps { logs: AuditLog[]; total: number; isLoading: boolean }

function StatsCards({ logs, total, isLoading }: StatsCardsProps) {
  const today = new Date().toISOString().slice(0, 10)
  const todayCount    = logs.filter((l) => l.createdAt?.startsWith(today)).length
  const apptCount     = logs.filter((l) => detectCategory(l.actionType) === 'APPOINTMENT').length
  const patientCount  = logs.filter((l) => detectCategory(l.actionType) === 'PATIENT').length
  const staffCount    = logs.filter((l) => detectCategory(l.actionType) === 'STAFF').length
  const followupCount = logs.filter((l) => detectCategory(l.actionType) === 'FOLLOWUP').length

  const cards = [
    { label: "Today's Activities", value: todayCount,    icon: Activity,  color: 'text-primary' },
    { label: 'Appointment Actions', value: apptCount,    icon: Calendar,  color: 'text-blue-600' },
    { label: 'Patient Actions',     value: patientCount, icon: Users,     color: 'text-green-600' },
    { label: 'Staff Actions',       value: staffCount,   icon: UserCog,   color: 'text-yellow-600' },
    { label: 'Follow-up Actions',   value: followupCount, icon: FileText, color: 'text-cyan-600' },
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
              <p className="text-2xl font-bold">{card.value}</p>
              {card.label === "Today's Activities" && (
                <p className="text-xs text-muted-foreground mt-1">{total.toLocaleString()} total</p>
              )}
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
  actionType: string
  userRole: string
}

const DEFAULT_FILTERS: Filters = {
  search: '',
  dateFrom: '',
  dateTo: '',
  actionType: 'ALL',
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
    filters.actionType !== 'ALL' ||
    filters.userRole !== 'ALL'

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Filters</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search user, description…"
              value={filters.search}
              onChange={(e) => onChange('search', e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Date range */}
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

          {/* Action type */}
          <Select value={filters.actionType} onValueChange={(v) => onChange('actionType', v)}>
            <SelectTrigger><SelectValue placeholder="Action Type" /></SelectTrigger>
            <SelectContent>
              {ACTION_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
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
  const { data: log, isLoading } = useClinicAuditLogById(logId)

  return (
    <Sheet open={!!logId} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Activity Detail</SheetTitle>
          <SheetDescription>Full details for this activity</SheetDescription>
        </SheetHeader>

        {isLoading ? (
          <div className="mt-6 space-y-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="h-3 w-20 mb-1" />
                <Skeleton className="h-5 w-full" />
              </div>
            ))}
          </div>
        ) : log ? (
          <div className="mt-6 space-y-5 divide-y">
            <div className="space-y-4 pb-4">
              <DrawerField label="Timestamp" value={formatDate(log.createdAt)} />
              <DrawerField label="User"      value={log.userName || log.userId || '—'} />
              <DrawerField label="Role"      value={<RoleBadge role={log.userRole} />} />
            </div>
            <div className="space-y-4 py-4">
              <DrawerField label="Action Type" value={
                <div className="flex items-center gap-2 flex-wrap">
                  <ClinicActionBadge actionType={log.actionType} />
                  <span className="font-mono text-xs text-muted-foreground">{log.actionType}</span>
                </div>
              } />
              <DrawerField label="Entity Type" value={log.entityType || '—'} />
              <DrawerField label="Entity ID"   value={log.entityId} mono />
              <DrawerField label="Description" value={log.description} />
            </div>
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
            <p>Activity not found</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

// ─── Table ────────────────────────────────────────────────────────────────────

type SortField = 'createdAt' | 'actionType' | 'userName' | 'entityType'
type SortOrder = 'asc' | 'desc'

interface TableProps {
  logs: AuditLog[]
  isLoading: boolean
  page: number
  limit: number
  total: number
  sortBy: SortField
  sortOrder: SortOrder
  onPageChange: (p: number) => void
  onLimitChange: (l: number) => void
  onSort: (f: SortField) => void
  onRowClick: (id: string) => void
}

function SortIcon({ field, sortBy, sortOrder }: { field: string; sortBy: SortField; sortOrder: SortOrder }) {
  if (field !== sortBy) return <ArrowUpDown className="ml-1 inline h-3 w-3 opacity-40" />
  return sortOrder === 'asc'
    ? <ArrowUp className="ml-1 inline h-3 w-3" />
    : <ArrowDown className="ml-1 inline h-3 w-3" />
}

function AuditLogTable({ logs, isLoading, page, limit, total, sortBy, sortOrder, onPageChange, onLimitChange, onSort, onRowClick }: TableProps) {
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
          <p className="font-medium">No activities found</p>
          <p className="mt-1 text-sm text-muted-foreground">Try adjusting your filters or date range</p>
        </CardContent>
      </Card>
    )
  }

  const cols: { key: string; label: string; sortable?: boolean }[] = [
    { key: 'createdAt',   label: 'Timestamp',   sortable: true },
    { key: 'userName',    label: 'User',        sortable: true },
    { key: 'userRole',    label: 'Role' },
    { key: 'actionType',  label: 'Action Type', sortable: true },
    { key: 'entityType',  label: 'Entity Type', sortable: true },
    { key: 'description', label: 'Description' },
    { key: 'actions',     label: '' },
  ]

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40">
              <tr>
                {cols.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground whitespace-nowrap',
                      col.sortable && 'cursor-pointer select-none hover:text-foreground'
                    )}
                    onClick={() => col.sortable && onSort(col.key as SortField)}
                  >
                    {col.label}
                    {col.sortable && <SortIcon field={col.key} sortBy={sortBy} sortOrder={sortOrder} />}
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
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-medium">
                    {log.userName || log.userId?.slice(0, 8) || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <RoleBadge role={log.userRole} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <ClinicActionBadge actionType={log.actionType} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs capitalize">
                    {(log.entityType || '—').replace(/_/g, ' ')}
                  </td>
                  <td className="px-4 py-3 max-w-[240px]">
                    <p className="truncate text-xs text-muted-foreground">
                      {log.description || log.actionType?.replace(/_/g, ' ') || '—'}
                    </p>
                  </td>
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
              {total === 0 ? '0' : `${Math.min((page - 1) * limit + 1, total)}–${Math.min(page * limit, total)}`} of {total.toLocaleString()}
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
  const isNetwork = !navigator.onLine
  return (
    <Card>
      <CardContent className="py-16 text-center">
        {isNetwork
          ? <WifiOff className="mx-auto mb-3 h-10 w-10 text-muted-foreground opacity-60" />
          : <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-destructive opacity-60" />}
        <p className={cn('font-medium', !isNetwork && 'text-destructive')}>
          {isNetwork ? 'Network Error' : 'Failed to load activities'}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {isNetwork ? 'Check your connection and try again.' : error.message}
        </p>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ClinicAuditLogsPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [sortBy, setSortBy] = useState<SortField>('createdAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const queryParams = {
    page,
    limit,
    sortBy,
    sortOrder,
    search:     filters.search || undefined,
    dateFrom:   filters.dateFrom || undefined,
    dateTo:     filters.dateTo || undefined,
    actionType: filters.actionType !== 'ALL' ? filters.actionType : undefined,
    userRole:   filters.userRole !== 'ALL' ? filters.userRole : undefined,
  }

  const { data, isLoading, error } = useClinicAuditLogs(queryParams)

  const handleFilterChange = useCallback((key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }, [])

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setPage(1)
  }, [])

  const handleSort = useCallback((field: SortField) => {
    setSortBy((prev) => {
      if (prev === field) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
      else setSortOrder('desc')
      return field
    })
    setPage(1)
  }, [])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.AUDIT_LOGS, 'clinic'] })
    setIsRefreshing(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Activity Logs</h2>
          <p className="text-muted-foreground">Monitor all staff activities and operational changes in your clinic</p>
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

      {/* Stats */}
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
          sortBy={sortBy}
          sortOrder={sortOrder}
          onPageChange={setPage}
          onLimitChange={setLimit}
          onSort={handleSort}
          onRowClick={setSelectedLogId}
        />
      )}

      {/* Detail Drawer */}
      <AuditLogDrawer logId={selectedLogId} onClose={() => setSelectedLogId(null)} />
    </div>
  )
}
