import { useState, useEffect, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDoctors } from '@/services/queries/useDoctors'
import { useAuthStore } from '@/store'
import { ROUTES } from '@/constants'
import { Button, Input } from '@/components/ui'
import { EmptyState, ListSkeleton, ErrorState } from '@/components/feedback'
import { Search, Settings, ChevronLeft, ChevronRight } from 'lucide-react'

const DOCTOR_GRADIENT = 'from-emerald-500 to-teal-600'

export default function AvailabilityListPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const limit = 20

  // Debounce search by 300ms
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    setPage(1)
  }, [search])

  const { data: doctorsData, isLoading, error, refetch } = useDoctors({ limit })

  const allDoctors: any[] = doctorsData?.data || []

  // Client-side filter by name (search)
  const doctors = search
    ? allDoctors.filter((d: any) => {
        const name = `${d.firstName ?? ''} ${d.lastName ?? ''}`.toLowerCase()
        return name.includes(search.toLowerCase())
      })
    : allDoctors

  // Pagination (client-side since we load all at once)
  const total = doctors.length
  const totalPages = Math.ceil(total / limit)
  const pageDoctors = doctors.slice((page - 1) * limit, page * limit)

  if (error) {
    return (
      <ErrorState
        title="Failed to load doctors"
        message="An error occurred while fetching doctor availability. Please try again."
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-in-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Doctor Availability</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage and configure doctor schedules
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="animate-in-up delay-100 max-w-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by doctor name..."
            value={searchInput}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchInput(e.target.value)}
            className="rounded-xl pl-9 focus:ring-primary/15"
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <ListSkeleton items={6} />
      ) : pageDoctors.length === 0 ? (
        <EmptyState
          icon="search"
          title={search ? 'No doctors match your search' : 'No doctors found'}
          description={
            search
              ? `No doctors found for "${search}". Try a different name.`
              : 'No doctors are registered in the system yet.'
          }
        />
      ) : (
        <div className="animate-in-up delay-200 space-y-2">
          {pageDoctors.map((doctor: any, i: number) => {
            const initial = (
              (doctor.firstName?.[0] ?? '') + (doctor.lastName?.[0] ?? '')
            ).toUpperCase() || '?'
            const fullName = `${doctor.firstName ?? ''} ${doctor.lastName ?? ''}`.trim()

            return (
              <div
                key={doctor.id}
                className="group rounded-xl border border-border/60 bg-card p-4 flex items-center gap-4 hover:border-primary/30 hover:bg-accent/40 transition-all"
                style={{ animationDelay: `${i * 25}ms` }}
              >
                {/* Avatar */}
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${DOCTOR_GRADIENT} text-white font-bold text-base shadow-sm`}
                >
                  {initial}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{fullName}</p>
                  {doctor.specialization && (
                    <p className="text-xs text-muted-foreground">{doctor.specialization}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-2">
                  {(user?.role === 'clinic_admin' || user?.id === doctor.id) && (
                    <Button
                      size="sm"
                      onClick={() => navigate(`${ROUTES.AVAILABILITY}/${doctor.id}`)}
                      className="gap-1.5"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Set Availability
                    </Button>
                  )}
                  {user?.role !== 'clinic_admin' && user?.id !== doctor.id && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`${ROUTES.AVAILABILITY}/${doctor.id}`)}
                    >
                      View
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages} · {total} total
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
