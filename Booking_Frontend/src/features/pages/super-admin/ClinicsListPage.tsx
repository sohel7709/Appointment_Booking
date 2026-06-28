import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { useClinics, useActivateClinic, useSuspendClinic } from '@/services/queries/useClinics'
import { DataTable, Column, SearchBar, FilterDropdown, StatusBadge, PlanBadge } from '@/components/data-display'
import { Button } from '@/components/ui'
import { Skeleton, ConfirmDialog } from '@/components/feedback'
import { toast } from 'sonner'
import { Plus, Edit, Eye, Pause, Play } from 'lucide-react'
import type { Clinic } from '@/types'

const statusFilterOptions = [
  { value: 'active', label: 'Active' },
  { value: 'trial', label: 'Trial' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'expired', label: 'Expired' },
]

export default function ClinicsListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [limit] = useState(10)

  const [suspendDialog, setSuspendDialog] = useState<{ open: boolean; clinicId: string; clinicName: string }>({
    open: false,
    clinicId: '',
    clinicName: '',
  })
  const [activateDialog, setActivateDialog] = useState<{ open: boolean; clinicId: string; clinicName: string }>({
    open: false,
    clinicId: '',
    clinicName: '',
  })

  const { data, isLoading, error } = useClinics({
    page,
    limit,
    search: search || undefined,
    status: statusFilter !== 'all' ? statusFilter.toUpperCase() : undefined,
  })

  const activateClinic = useActivateClinic()
  const suspendClinic = useSuspendClinic()

  const handleView = (id: string) => {
    navigate(`${ROUTES.CLINIC_DETAIL}/${id}`)
  }

  const handleEdit = (id: string) => {
    navigate(`${ROUTES.CLINIC_EDIT}/${id}`)
  }

  const handleActivateConfirm = async () => {
    try {
      await activateClinic.mutateAsync(activateDialog.clinicId)
      toast.success('Clinic activated successfully')
      setActivateDialog({ open: false, clinicId: '', clinicName: '' })
    } catch {
      toast.error('Failed to activate clinic')
    }
  }

  const handleSuspendConfirm = async () => {
    try {
      await suspendClinic.mutateAsync(suspendDialog.clinicId)
      toast.success('Clinic suspended successfully')
      setSuspendDialog({ open: false, clinicId: '', clinicName: '' })
    } catch {
      toast.error('Failed to suspend clinic')
    }
  }

  const getStatusFromClinic = (clinic: Clinic): string => {
    const backendStatus = (clinic as any).status
    if (backendStatus) return String(backendStatus).toLowerCase()
    if (!clinic.isActive) return 'suspended'
    if (clinic.subscriptionPlan?.name?.toLowerCase() === 'trial') return 'trial'
    return 'active'
  }

  const columns: Column<Clinic>[] = [
    {
      key: 'name',
      header: 'Clinic Name',
      cell: (row: Clinic) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-sm text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'slug',
      header: 'Slug',
      cell: (row: Clinic) => {
        // Generate slug from name if not available
        const slug = (row as any).slug || row.name?.toLowerCase().replace(/\s+/g, '-') || '-'
        return (
          <span className="text-sm text-muted-foreground">
            {slug}
          </span>
        )
      },
    },
    {
      key: 'subscriptionPlan',
      header: 'Plan',
      cell: (row: Clinic) => (
        <PlanBadge name={row.subscriptionPlan?.name || 'Free'} />
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      cell: (row: Clinic) => (
        <StatusBadge status={getStatusFromClinic(row)} />
      ),
    },
    {
      key: 'createdAt',
      header: 'Created Date',
      cell: (row: Clinic) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      cell: (row: Clinic) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => handleView(row.id)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleEdit(row.id)}>
            <Edit className="h-4 w-4" />
          </Button>
          {row.isActive ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setSuspendDialog({ open: true, clinicId: row.id, clinicName: row.name })
              }
            >
              <Pause className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setActivateDialog({ open: true, clinicId: row.id, clinicName: row.name })
              }
            >
              <Play className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
        <p className="text-destructive">Failed to load clinics. Please try again.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Clinics</h2>
          <p className="text-muted-foreground">
            Manage all clinics on the platform
          </p>
        </div>
        <Button onClick={() => navigate(ROUTES.CLINIC_CREATE)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Clinic
        </Button>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          placeholder="Search by clinic name, email, or phone..."
          className="w-full sm:max-w-sm"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={(value) => {
            setStatusFilter(value)
            setPage(1)
          }}
          options={statusFilterOptions}
          placeholder="All Status"
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <DataTable
          data={data?.data || []}
          columns={columns}
          page={page}
          limit={limit}
          total={data?.pagination?.total}
          onPageChange={setPage}
          emptyMessage={
            error
              ? 'Failed to load clinics'
              : `No clinics found${data?.pagination?.total === 0 ? ' (total=0)' : ''}`
          }
        />
      )}


      {/* Suspend Confirm Dialog */}
      <ConfirmDialog
        open={suspendDialog.open}
        onOpenChange={(open) => setSuspendDialog({ ...suspendDialog, open })}
        title="Suspend Clinic"
        description={`Are you sure you want to suspend ${suspendDialog.clinicName}? The clinic and all its data will be inaccessible.`}
        confirmText="Suspend"
        variant="destructive"
        isLoading={suspendClinic.isPending}
        onConfirm={handleSuspendConfirm}
      />

      {/* Activate Confirm Dialog */}
      <ConfirmDialog
        open={activateDialog.open}
        onOpenChange={(open) => setActivateDialog({ ...activateDialog, open })}
        title="Activate Clinic"
        description={`Are you sure you want to activate ${activateDialog.clinicName}? The clinic will regain access to the platform.`}
        confirmText="Activate"
        isLoading={activateClinic.isPending}
        onConfirm={handleActivateConfirm}
      />
    </div>
  )
}