import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { useStaff, useActivateStaff, useDeactivateStaff, useDeleteStaff } from '@/services/queries/useStaff'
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
  Mail,
  Phone,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import type { StaffMember } from '@/types'

const ROLE_OPTIONS = [
  { value: '', label: 'All Roles' },
  { value: 'DOCTOR', label: 'Doctor' },
  { value: 'RECEPTIONIST', label: 'Receptionist' },
  { value: 'CLINIC_ADMIN', label: 'Clinic Admin' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

const ROLE_GRADIENT: Record<string, string> = {
  DOCTOR: 'from-emerald-500 to-teal-600',
  RECEPTIONIST: 'from-sky-500 to-blue-600',
  CLINIC_ADMIN: 'from-violet-500 to-purple-600',
}

const ROLE_LABEL: Record<string, string> = {
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  CLINIC_ADMIN: 'Clinic Admin',
}

function getRoleGradient(role: string): string {
  return ROLE_GRADIENT[String(role).toUpperCase()] ?? 'from-slate-400 to-slate-500'
}

export default function StaffListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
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
  }, [search, role, isActive])

  const { data, isLoading, error, refetch } = useStaff({
    page,
    limit,
    search: search || undefined,
    role: role || undefined,
    isActive: isActive ? isActive === 'true' : undefined,
  })

  const activateStaff = useActivateStaff()
  const deactivateStaff = useDeactivateStaff()
  const deleteStaff = useDeleteStaff()

  const staff: StaffMember[] = data?.data || []
  const total = data?.pagination?.total ?? 0
  const totalPages = Math.ceil(total / limit)

  const handleActivate = async (id: string) => {
    try {
      await activateStaff.mutateAsync(id)
      toast.success('Staff member activated')
    } catch {
      toast.error('Failed to activate staff member')
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await deactivateStaff.mutateAsync(id)
      toast.success('Staff member deactivated')
    } catch {
      toast.error('Failed to deactivate staff member')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this staff member?')) return
    try {
      await deleteStaff.mutateAsync(id)
      toast.success('Staff member deleted')
    } catch {
      toast.error('Failed to delete staff member')
    }
  }

  if (error) {
    return (
      <ErrorState
        title="Failed to load staff"
        message="An error occurred while fetching staff members. Please try again."
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-in-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Staff</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage clinic staff members
          </p>
        </div>
        <Button onClick={() => navigate(ROUTES.STAFF_CREATE)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Add Staff
        </Button>
      </div>

      {/* Filters */}
      <div className="animate-in-up delay-100 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="rounded-xl pl-9 focus:ring-primary/15"
          />
        </div>
        <SelectInput
          value={role}
          onValueChange={setRole}
          options={ROLE_OPTIONS}
          placeholder="All Roles"
          className="w-full sm:w-44"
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
      ) : staff.length === 0 ? (
        <EmptyState
          icon="user"
          title="No staff members found"
          description={
            search || role || isActive
              ? 'Try adjusting your filters to find staff members.'
              : 'Add your first staff member to get started.'
          }
          action={
            !search && !role && !isActive
              ? { label: 'Add Staff', onClick: () => navigate(ROUTES.STAFF_CREATE) }
              : undefined
          }
        />
      ) : (
        <div className="animate-in-up delay-200 space-y-2">
          {staff.map((member, i) => {
            const roleKey = String(member.role || '').toUpperCase()
            const gradient = getRoleGradient(roleKey)
            const roleLabel = ROLE_LABEL[roleKey] ?? member.role
            const initial = ((member.firstName?.[0] ?? '') + (member.lastName?.[0] ?? '')).toUpperCase() || '?'

            return (
              <div
                key={member.id}
                className="group rounded-xl border border-border/60 bg-card p-4 flex items-center gap-4 hover:border-primary/30 hover:bg-accent/40 transition-all"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {/* Avatar circle */}
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-white font-bold text-base shadow-sm`}
                >
                  {initial}
                </div>

                {/* Info */}
                <div className="flex flex-1 flex-wrap gap-x-6 gap-y-1 min-w-0">
                  <div className="min-w-[140px]">
                    <p className="font-semibold text-sm">
                      {member.firstName} {member.lastName}
                    </p>
                    {member.email && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </p>
                    )}
                  </div>

                  {member.phone && (
                    <div className="min-w-[120px]">
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="flex items-center gap-1 text-sm">
                        <Phone className="h-3 w-3 shrink-0 text-muted-foreground" />
                        {member.phone}
                      </p>
                    </div>
                  )}
                </div>

                {/* Role + Status + Actions */}
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {roleLabel}
                  </Badge>
                  <Badge variant={member.isActive ? 'default' : 'secondary'} className="text-xs">
                    {member.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => navigate(`${ROUTES.STAFF_EDIT}/${member.id}`)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  {member.isActive ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-orange-500"
                      onClick={() => handleDeactivate(member.id)}
                    >
                      <Pause className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-emerald-500"
                      onClick={() => handleActivate(member.id)}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(member.id)}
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
