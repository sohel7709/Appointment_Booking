import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { useServices, useActivateService, useDeactivateService, useDeleteService } from '@/services/queries/useServices'
import { Badge, Button, Input } from '@/components/ui'
import { SelectInput } from '@/components/forms'
import { EmptyState, ListSkeleton, ErrorState } from '@/components/feedback'
import { toast } from 'sonner'
import {
  Plus,
  Search,
  Edit,
  Pause,
  Play,
  Trash2,
  Clock,
  IndianRupee,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
} from 'lucide-react'
import type { Service } from '@/types'

const CATEGORY_OPTIONS = [
  { value: '', label: 'All Categories' },
  { value: 'consultation', label: 'Consultation' },
  { value: 'procedure', label: 'Procedure' },
  { value: 'examination', label: 'Examination' },
  { value: 'other', label: 'Other' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

const CATEGORY_GRADIENT: Record<string, string> = {
  consultation: 'icon-gradient-primary',
  procedure: 'icon-gradient-blue',
  examination: 'icon-gradient-teal',
  other: 'icon-gradient-orange',
}

export default function ServiceListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [isActive, setIsActive] = useState('')
  const [limit] = useState(10)

  // Debounce search by 300ms
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  // Reset page on filter change
  useEffect(() => {
    setPage(1)
  }, [search, category, isActive])

  const { data, isLoading, error, refetch } = useServices({
    page,
    limit,
    search: search || undefined,
    category: category || undefined,
    isActive: isActive ? isActive === 'true' : undefined,
  })

  const activateService = useActivateService()
  const deactivateService = useDeactivateService()
  const deleteService = useDeleteService()

  const services: Service[] = data?.data || []
  const total = data?.pagination?.total ?? 0
  const totalPages = Math.ceil(total / limit)

  const handleActivate = async (id: string) => {
    try {
      await activateService.mutateAsync(id)
      toast.success('Service activated')
    } catch {
      toast.error('Failed to activate service')
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await deactivateService.mutateAsync(id)
      toast.success('Service deactivated')
    } catch {
      toast.error('Failed to deactivate service')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this service?')) return
    try {
      await deleteService.mutateAsync(id)
      toast.success('Service deleted')
    } catch {
      toast.error('Failed to delete service')
    }
  }

  if (error) {
    return (
      <ErrorState
        title="Failed to load services"
        message="An error occurred while fetching services. Please try again."
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-in-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Services</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage clinic services and pricing
          </p>
        </div>
        <Button onClick={() => navigate(ROUTES.SERVICE_CREATE)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Add Service
        </Button>
      </div>

      {/* Filters */}
      <div className="animate-in-up delay-100 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search services..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="rounded-xl pl-9 focus:ring-primary/15"
          />
        </div>
        <SelectInput
          value={category}
          onValueChange={setCategory}
          options={CATEGORY_OPTIONS}
          placeholder="All Categories"
          className="w-full sm:w-48"
        />
        <SelectInput
          value={isActive}
          onValueChange={setIsActive}
          options={STATUS_OPTIONS}
          placeholder="All Status"
          className="w-full sm:w-36"
        />
      </div>

      {/* Content */}
      {isLoading ? (
        <ListSkeleton items={6} />
      ) : services.length === 0 ? (
        <EmptyState
          icon="folder"
          title="No services found"
          description={
            search || category || isActive
              ? 'Try adjusting your filters to find services.'
              : 'Add your first clinic service to get started.'
          }
          action={
            !search && !category && !isActive
              ? { label: 'Add Service', onClick: () => navigate(ROUTES.SERVICE_CREATE) }
              : undefined
          }
        />
      ) : (
        <div className="animate-in-up delay-200 space-y-2">
          {services.map((service, i) => {
            const catKey = (service.category || 'other').toLowerCase()
            const iconClass = CATEGORY_GRADIENT[catKey] ?? 'icon-gradient-primary'

            return (
              <div
                key={service.id}
                className="group rounded-xl border border-border/60 bg-card p-4 flex items-center gap-4 hover:border-primary/30 hover:bg-accent/40 transition-all"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {/* Icon */}
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
                >
                  <Stethoscope className="h-5 w-5 text-white" />
                </div>

                {/* Info */}
                <div className="flex flex-1 flex-wrap gap-x-6 gap-y-1 min-w-0">
                  <div className="min-w-[160px]">
                    <p className="font-semibold text-sm">{service.name}</p>
                    {service.description && (
                      <p className="text-xs text-muted-foreground truncate max-w-[220px]">
                        {service.description}
                      </p>
                    )}
                  </div>

                  <div className="min-w-[80px]">
                    <p className="text-xs text-muted-foreground">Duration</p>
                    <p className="flex items-center gap-1 text-sm font-medium">
                      <Clock className="h-3 w-3 shrink-0 text-muted-foreground" />
                      {service.duration} min
                    </p>
                  </div>

                  <div className="min-w-[80px]">
                    <p className="text-xs text-muted-foreground">Price</p>
                    <p className="flex items-center gap-1 text-sm font-medium">
                      <IndianRupee className="h-3 w-3 shrink-0 text-muted-foreground" />
                      {service.price.toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Category</p>
                    <Badge variant="outline" className="text-xs capitalize mt-0.5">
                      {service.category || 'Uncategorized'}
                    </Badge>
                  </div>
                </div>

                {/* Status + Actions */}
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={service.isActive ? 'default' : 'secondary'} className="text-xs">
                    {service.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => navigate(`${ROUTES.SERVICE_EDIT}/${service.id}`)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  {service.isActive ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-orange-500"
                      onClick={() => handleDeactivate(service.id)}
                    >
                      <Pause className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-emerald-500"
                      onClick={() => handleActivate(service.id)}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(service.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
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
