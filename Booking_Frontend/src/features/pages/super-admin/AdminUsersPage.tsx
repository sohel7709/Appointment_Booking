import { useState } from 'react'
import { useAdminUsers, useUpdateUserStatus, useResetUserPassword } from '@/services/queries/useAdminUsers'
import { SearchBar, FilterDropdown } from '@/components/data-display'
import { StatusBadge } from '@/components/data-display'
import { DataTable, Column } from '@/components/data-display'
import { Skeleton, ConfirmDialog } from '@/components/feedback'
import { Button, Input } from '@/components/ui'
import { toast } from 'sonner'
import { RefreshCw, Key, UserX, UserCheck } from 'lucide-react'
import type { User } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const roleFilterOptions = [
  { value: 'clinic_admin', label: 'Clinic Admin' },
  { value: 'receptionist', label: 'Receptionist' },
  { value: 'doctor', label: 'Doctor' },
  { value: 'patient', label: 'Patient' },
]

const statusFilterOptions = [
  { value: 'active', label: 'Active' },
  { value: 'disabled', label: 'Disabled' },
]

export default function AdminUsersPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [limit] = useState(10)

  // Dialog states
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    type: 'disable' | 'activate' | 'reset-password'
    userId: string
    userName: string
  }>({ open: false, type: 'disable', userId: '', userName: '' })

  const [resetPasswordDialog, setResetPasswordDialog] = useState<{
    open: boolean
    userId: string
    userName: string
  }>({ open: false, userId: '', userName: '' })

  const [newPassword, setNewPassword] = useState('')

  const { data, isLoading, error } = useAdminUsers({
    page,
    limit,
    search: search || undefined,
    role: roleFilter !== 'all' ? roleFilter : undefined,
    isActive: statusFilter === 'active' ? true : statusFilter === 'disabled' ? false : undefined,
  })

  const updateStatus = useUpdateUserStatus()
  const resetPassword = useResetUserPassword()

  const handleDisable = async () => {
    try {
      await updateStatus.mutateAsync({ userId: confirmDialog.userId, isActive: false })
      toast.success('User disabled successfully')
      setConfirmDialog({ ...confirmDialog, open: false })
    } catch {
      toast.error('Failed to disable user')
    }
  }

  const handleActivate = async (userId: string) => {
    try {
      await updateStatus.mutateAsync({ userId, isActive: true })
      toast.success('User activated successfully')
    } catch {
      toast.error('Failed to activate user')
    }
  }

  const handleResetPassword = async () => {
    if (!newPassword) {
      toast.error('Please enter a new password')
      return
    }
    try {
      await resetPassword.mutateAsync({ userId: resetPasswordDialog.userId, newPassword })
      toast.success('Password reset successfully')
      setResetPasswordDialog({ open: false, userId: '', userName: '' })
      setNewPassword('')
    } catch {
      toast.error('Failed to reset password')
    }
  }

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'User',
      cell: (row: User) => (
        <div>
          <p className="font-medium">{row.firstName} {row.lastName}</p>
          <p className="text-sm text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      cell: (row: User) => (
        <span className="text-sm capitalize">{row.role.replace('_', ' ')}</span>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      cell: (row: User) => (
        <StatusBadge status={row.isActive ? 'active' : 'suspended'} />
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      cell: (row: User) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      cell: (row: User) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() =>
              setResetPasswordDialog({
                open: true,
                userId: row.id,
                userName: `${row.firstName} ${row.lastName}`,
              })
            }
          >
            <Key className="h-4 w-4" />
          </Button>
          {row.isActive ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setConfirmDialog({
                  open: true,
                  type: 'disable',
                  userId: row.id,
                  userName: `${row.firstName} ${row.lastName}`,
                })
              }
            >
              <UserX className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleActivate(row.id)}
            >
              <UserCheck className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
        <p className="text-destructive">Failed to load users. Please try again.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">Admin Users</h2>
        <p className="text-muted-foreground">
          Manage all users across the platform
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={(value) => {
            setSearch(value)
            setPage(1)
          }}
          placeholder="Search by name or email..."
          className="w-full sm:max-w-sm"
        />
        <FilterDropdown
          value={roleFilter}
          onChange={(value) => {
            setRoleFilter(value)
            setPage(1)
          }}
          options={roleFilterOptions}
          placeholder="All Roles"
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
          emptyMessage="No users found"
        />
      )}

      {/* Confirm Disable Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
        title="Disable User"
        description={`Are you sure you want to disable ${confirmDialog.userName}? They will lose access to the platform.`}
        confirmText="Disable"
        variant="destructive"
        isLoading={updateStatus.isPending}
        onConfirm={handleDisable}
      />

      {/* Reset Password Dialog */}
      <Dialog
        open={resetPasswordDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setResetPasswordDialog({ open: false, userId: '', userName: '' })
            setNewPassword('')
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Set a new password for {resetPasswordDialog.userName}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setResetPasswordDialog({ open: false, userId: '', userName: '' })
                setNewPassword('')
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleResetPassword}
              disabled={!newPassword || resetPassword.isPending}
            >
              {resetPassword.isPending && <RefreshCw className="mr-2 h-4 w-4 animate-spin" />}
              Reset Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}