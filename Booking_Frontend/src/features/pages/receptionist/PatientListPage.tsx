import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { usePatients } from '@/services/queries/usePatients'
import { Button, Input, Badge } from '@/components/ui'
import { ListSkeleton, EmptyState, ErrorState } from '@/components/feedback'
import { Search, Phone, Mail, Calendar, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Patient } from '@/types'

export default function PatientListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const { data, isLoading, error, refetch } = usePatients({
    page,
    limit,
    search: search || undefined,
  })

  const patients: Patient[] = data?.data || []
  const total: number = data?.pagination?.total || 0
  const totalPages = Math.ceil(total / limit)

  const handleViewProfile = (id: string) => {
    navigate(`${ROUTES.PATIENTS}/${id}`)
  }

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader onCreateClick={() => navigate(ROUTES.PATIENT_CREATE)} />
        <ErrorState
          title="Failed to load patients"
          message="An error occurred while fetching patient records. Please try again."
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 animate-in-up">
        <div>
          <h1 className="text-2xl font-bold text-gradient">Patients</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Manage and view patient records</p>
        </div>
        {/* Desktop: normal button; Mobile: hidden (replaced by FAB) */}
        <Button
          onClick={() => navigate(ROUTES.PATIENT_CREATE)}
          className="rounded-xl gap-2 shrink-0 hidden md:flex"
        >
          <Plus className="h-4 w-4" />
          Create Patient
        </Button>
      </div>

      {/* Search bar — full-width on mobile */}
      <div className="animate-in-up delay-100">
        <div className="relative w-full sm:w-[280px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or mobile…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9 rounded-xl h-11 w-full"
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="animate-in-up delay-200">
          <ListSkeleton items={5} />
        </div>
      ) : patients.length === 0 ? (
        <div className="animate-in-up delay-200">
          <EmptyState
            icon="user"
            title="No patients found"
            description={
              search
                ? `No results for "${search}". Try a different name or mobile number.`
                : 'No patients have been registered yet. Create the first one to get started.'
            }
            action={
              !search
                ? { label: 'Create Patient', onClick: () => navigate(ROUTES.PATIENT_CREATE) }
                : undefined
            }
            secondaryAction={
              search ? { label: 'Clear search', onClick: () => setSearchInput('') } : undefined
            }
          />
        </div>
      ) : (
        <div className="space-y-2 animate-in-up delay-200">
          {patients.map((patient: Patient, i: number) => (
            <PatientCard
              key={patient.id}
              patient={patient}
              index={i}
              onClick={() => handleViewProfile(patient.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between animate-in-up delay-300">
          <p className="text-sm text-muted-foreground">
            <span className="hidden sm:inline">
              Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} patients
            </span>
            <span className="sm:hidden">
              {page} / {totalPages}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg gap-1 h-10"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Prev</span>
            </Button>
            <span className="text-sm font-medium px-1 hidden sm:inline">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg gap-1 h-10"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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
        onClick={() => navigate(ROUTES.PATIENT_CREATE)}
        aria-label="Create Patient"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  )
}

function PageHeader({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gradient">Patients</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Manage and view patient records</p>
      </div>
      <Button onClick={onCreateClick} className="rounded-xl gap-2 shrink-0 hidden md:flex">
        <Plus className="h-4 w-4" />
        Create Patient
      </Button>
    </div>
  )
}

function PatientCard({
  patient,
  index,
  onClick,
}: {
  patient: Patient
  index: number
  onClick: () => void
}) {
  const initial = patient.name ? patient.name.charAt(0).toUpperCase() : '?'
  const genderLabel = patient.gender
    ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
    : null

  return (
    <div
      className="rounded-xl border border-border/60 p-4 flex items-center gap-3 hover:border-primary/30 hover:bg-accent/40 cursor-pointer transition-all group animate-in-up"
      style={{ animationDelay: `${index * 40}ms` }}
      onClick={onClick}
    >
      {/* Avatar */}
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white font-semibold text-base">
        {initial}
      </div>

      {/* Name + phone (always visible) */}
      <div className="min-w-0 flex-1">
        <p className="font-medium truncate">{patient.name}</p>
        {/* Phone: shown on mobile, hidden on sm (moved to contact column) */}
        {patient.mobile && (
          <p className="flex items-center gap-1 text-xs text-muted-foreground sm:hidden">
            <Phone className="h-3 w-3 shrink-0" />
            {patient.mobile}
          </p>
        )}
        {/* ID: shown always */}
        <p className="text-xs text-muted-foreground font-mono hidden sm:block">#{patient.id.slice(0, 8)}</p>
      </div>

      {/* Contact (phone + email) — hidden on mobile */}
      <div className="hidden sm:flex flex-col gap-0.5 min-w-0 flex-1">
        {patient.mobile && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{patient.mobile}</span>
          </div>
        )}
        {patient.email && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{patient.email}</span>
          </div>
        )}
      </div>

      {/* Gender + DOB — hidden on mobile */}
      <div className="hidden md:flex flex-col items-end gap-1 shrink-0">
        {genderLabel && (
          <Badge variant="outline" className="text-xs">
            {genderLabel}
          </Badge>
        )}
        {patient.dob && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {patient.dob}
          </div>
        )}
      </div>

      {/* View arrow */}
      <div className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-primary font-medium text-sm">
        →
      </div>
    </div>
  )
}
