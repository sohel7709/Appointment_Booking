import { useState, useEffect, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { useAppointments, useUpdateAppointment, useCompleteAppointment } from '@/services/queries/useAppointments'
import { Button, Input } from '@/components/ui'
import { SelectInput } from '@/components/forms'
import { EmptyState, ListSkeleton, ErrorState } from '@/components/feedback'
import { to12HourTime } from '@/utils/date'
import {
  Search,
  Calendar,
  Clock,
  User,
  Stethoscope,
  Plus,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  X,
} from 'lucide-react'
import type { Appointment, AppointmentStatus } from '@/types'

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'NO_SHOW', label: 'No Show' },
]

function getStatusColor(status: AppointmentStatus) {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
    case 'COMPLETED':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    case 'CANCELLED':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    case 'NO_SHOW':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    default:
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export default function AppointmentListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [doctorId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [limit] = useState(10)
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Debounce search input by 300ms
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [search, status, startDate, endDate])

  const { data, isLoading, error, refetch } = useAppointments({
    page,
    limit,
    search: search || undefined,
    status: status || undefined,
    doctorId: doctorId || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  })

  const updateAppointment = useUpdateAppointment()
  const completeAppointment = useCompleteAppointment()

  const appointments: Appointment[] = data?.data || []
  const total = data?.pagination?.total ?? 0
  const totalPages = Math.ceil(total / limit)

  // Count active filters (excluding search which has its own bar)
  const activeFilterCount = [status, startDate, endDate].filter(Boolean).length

  if (error) {
    return (
      <ErrorState
        title="Failed to load appointments"
        message="An error occurred while fetching appointments. Please try again."
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-in-up flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage and track appointment schedules
          </p>
        </div>
        {/* "New Appointment" button: hidden on mobile (replaced by FAB), shown on md+ */}
        <Button onClick={() => navigate(ROUTES.APPOINTMENT_CREATE)} className="shrink-0 hidden md:flex">
          <Plus className="mr-2 h-4 w-4" />
          Create Appointment
        </Button>
      </div>

      {/* Search + Filter bar */}
      <div className="animate-in-up delay-100 space-y-3">
        {/* Search row */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by patient or doctor..."
              value={searchInput}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchInput(e.target.value)}
              className="rounded-xl pl-9 h-11 focus:ring-primary/15 w-full"
            />
          </div>
          {/* Filter toggle button — mobile only */}
          <Button
            variant="outline"
            className="md:hidden h-11 px-3 rounded-xl gap-1.5 shrink-0"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <Filter className="h-4 w-4" />
            {activeFilterCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {/* Desktop filter row: always visible */}
        <div className="hidden md:flex gap-2 items-center flex-wrap">
          <SelectInput
            value={status}
            onValueChange={setStatus}
            options={STATUS_OPTIONS}
            placeholder="All Statuses"
            className="w-44"
          />
          <Input
            type="date"
            value={startDate}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)}
            className="w-40 rounded-xl focus:ring-primary/15"
          />
          <Input
            type="date"
            value={endDate}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value)}
            className="w-40 rounded-xl focus:ring-primary/15"
          />
        </div>

        {/* Mobile collapsible filter panel */}
        {filtersOpen && (
          <div className="md:hidden rounded-2xl border border-border/60 bg-card p-4 space-y-3 animate-in-up">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Filters</p>
              <button
                onClick={() => {
                  setStatus('')
                  setStartDate('')
                  setEndDate('')
                }}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                <X className="h-3 w-3" />
                Clear all
              </button>
            </div>
            <SelectInput
              value={status}
              onValueChange={setStatus}
              options={STATUS_OPTIONS}
              placeholder="All Statuses"
              className="w-full"
            />
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">From</p>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)}
                  className="rounded-xl focus:ring-primary/15 h-11"
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">To</p>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value)}
                  className="rounded-xl focus:ring-primary/15 h-11"
                />
              </div>
            </div>
            <Button
              size="sm"
              className="w-full rounded-xl"
              onClick={() => setFiltersOpen(false)}
            >
              Apply Filters
            </Button>
          </div>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <ListSkeleton items={6} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="No appointments found"
          description={
            search || status || startDate || endDate
              ? 'Try adjusting your filters to find appointments.'
              : 'No appointments have been scheduled yet.'
          }
          action={
            !search && !status
              ? { label: 'Create Appointment', onClick: () => navigate(ROUTES.APPOINTMENT_CREATE) }
              : undefined
          }
        />
      ) : (
        <div className="animate-in-up delay-200 space-y-2">
          {appointments.map((apt, i) => (
            <div
              key={apt.id}
              className="group rounded-xl border border-border/60 bg-card hover:border-primary/30 hover:bg-accent/40 cursor-pointer transition-all"
              style={{ animationDelay: `${i * 30}ms` }}
              onClick={() => navigate(`${ROUTES.APPOINTMENTS}/${apt.id}`)}
            >
              {/* Mobile layout */}
              <div className="flex items-start gap-3 p-4 md:hidden">
                <div className="icon-gradient-blue flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl text-white mt-0.5">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  {/* Row 1: patient name + status */}
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <p className="font-semibold text-sm truncate">
                      {apt.patientName || `ID: ${apt.patientId.slice(0, 8)}…`}
                    </p>
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold capitalize ${getStatusColor(apt.status)}`}>
                      {apt.status.toLowerCase().replace('_', ' ')}
                    </span>
                  </div>
                  {/* Row 2: doctor name */}
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mb-0.5">
                    <Stethoscope className="h-3 w-3 shrink-0" />
                    {apt.doctorName || `ID: ${apt.doctorId.slice(0, 8)}…`}
                  </p>
                  {/* Row 3: date + time */}
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3 shrink-0" />
                    {formatDate(apt.date)} · {to12HourTime(apt.startTime)} – {to12HourTime(apt.endTime)}
                  </p>
                </div>
                {/* Action buttons */}
                <div className="flex flex-col gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {apt.status === 'PENDING' && (
                    <Button
                      variant="default"
                      size="sm"
                      className="h-8 px-2 text-xs"
                      disabled={updateAppointment.isPending}
                      onClick={async (e) => {
                        e.stopPropagation()
                        try { await updateAppointment.mutateAsync({ id: apt.id, data: { status: 'CONFIRMED' } }) } catch { /* handled */ }
                      }}
                    >
                      Confirm
                    </Button>
                  )}
                  {apt.status === 'CONFIRMED' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-8 px-2 text-xs"
                      disabled={completeAppointment.isPending}
                      onClick={async (e) => {
                        e.stopPropagation()
                        try { await completeAppointment.mutateAsync({ id: apt.id }) } catch { /* handled */ }
                      }}
                    >
                      Done
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`${ROUTES.APPOINTMENTS}/${apt.id}`)
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Desktop layout */}
              <div className="hidden md:flex items-center gap-4 p-4">
                {/* Date/Time block */}
                <div className="icon-gradient-blue flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-white">
                  <Calendar className="h-5 w-5" />
                </div>

                <div className="flex flex-1 flex-wrap gap-x-6 gap-y-1 min-w-0">
                  {/* Date & Time */}
                  <div className="min-w-[130px]">
                    <p className="text-sm font-semibold">{formatDate(apt.date)}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {to12HourTime(apt.startTime)} – {to12HourTime(apt.endTime)}
                    </p>
                  </div>

                  {/* Patient */}
                  <div className="min-w-[120px]">
                    <p className="text-xs text-muted-foreground">Patient</p>
                    <button
                      type="button"
                      className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      onClick={(e) => {
                        e.stopPropagation()
                        navigate(`${ROUTES.PATIENTS}/${apt.patientId}`)
                      }}
                    >
                      <User className="h-3 w-3 shrink-0" />
                      {apt.patientName || `ID: ${apt.patientId.slice(0, 8)}…`}
                    </button>
                  </div>

                  {/* Doctor */}
                  <div className="min-w-[120px]">
                    <p className="text-xs text-muted-foreground">Doctor</p>
                    <p className="flex items-center gap-1 text-sm font-medium">
                      <Stethoscope className="h-3 w-3 shrink-0 text-muted-foreground" />
                      {apt.doctorName || `ID: ${apt.doctorId.slice(0, 8)}…`}
                    </p>
                  </div>

                  {/* Type */}
                  <div>
                    <p className="text-xs text-muted-foreground">Type</p>
                    <p className="text-sm capitalize">
                      {apt.type.replace('_', ' ')}
                    </p>
                  </div>
                </div>

                {/* Status + Actions */}
                <div className="flex shrink-0 items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${getStatusColor(apt.status)}`}>
                    {apt.status.toLowerCase().replace('_', ' ')}
                  </span>
                  {apt.status === 'PENDING' && (
                    <Button
                      variant="default"
                      size="sm"
                      disabled={updateAppointment.isPending}
                      onClick={async (e) => {
                        e.stopPropagation()
                        try { await updateAppointment.mutateAsync({ id: apt.id, data: { status: 'CONFIRMED' } }) } catch { /* handled */ }
                      }}
                    >
                      Confirm
                    </Button>
                  )}
                  {apt.status === 'CONFIRMED' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={completeAppointment.isPending}
                      onClick={async (e) => {
                        e.stopPropagation()
                        try { await completeAppointment.mutateAsync({ id: apt.id }) } catch { /* handled */ }
                      }}
                    >
                      Complete
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`${ROUTES.APPOINTMENTS}/${apt.id}`)
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          {/* Page info: hidden on mobile to save space */}
          <p className="hidden sm:block text-sm text-muted-foreground">
            Page {page} of {totalPages} · {total} total
          </p>
          {/* Mobile: just prev/next */}
          <p className="sm:hidden text-sm text-muted-foreground">
            {page} / {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Previous</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Floating Action Button — mobile only */}
      <button
        className="fixed bottom-5 right-5 z-40 md:hidden flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 transition-all active:scale-95"
        onClick={() => navigate(ROUTES.APPOINTMENT_CREATE)}
        aria-label="Create Appointment"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  )
}
