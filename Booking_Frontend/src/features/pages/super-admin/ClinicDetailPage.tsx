import { useNavigate, useParams } from 'react-router-dom'
import { useClinic } from '@/services/queries/useClinics'
import { useActivateClinic, useSuspendClinic } from '@/services/queries/useClinics'
import { useClinicUsers } from '@/services/queries/useClinicAdmins'
import { ROUTES } from '@/constants'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui'
import { StatusBadge, PlanBadge, StatCard } from '@/components/data-display'
import { Skeleton } from '@/components/feedback'
import { toast } from 'sonner'
import { ArrowLeft, Edit, Building, Users, User, CalendarDays, Pause, Play, UserPlus, Mail } from 'lucide-react'

export default function ClinicDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { data: clinic, isLoading, error } = useClinic(id || '')
  const { data: clinicUsers, isLoading: isLoadingUsers } = useClinicUsers(id || '')
  const activateClinic = useActivateClinic()
  const suspendClinic = useSuspendClinic()

  const handleActivate = async () => {
    if (!id) return
    try {
      await activateClinic.mutateAsync(id)
      toast.success('Clinic activated successfully')
    } catch {
      toast.error('Failed to activate clinic')
    }
  }

  const handleSuspend = async () => {
    if (!id) return
    try {
      await suspendClinic.mutateAsync(id)
      toast.success('Clinic suspended successfully')
    } catch {
      toast.error('Failed to suspend clinic')
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error || !clinic) {
    return (
      <div className="flex h-96 flex-col items-center justify-center">
        <p className="text-lg text-muted-foreground">Clinic not found</p>
        <Button onClick={() => navigate(ROUTES.CLINICS)} className="mt-4">
          Back to Clinics
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate(ROUTES.CLINICS)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{clinic.name}</h2>
              <StatusBadge status={clinic.isActive ? 'active' : 'suspended'} />
              {clinic.subscriptionPlan && (
                <PlanBadge name={clinic.subscriptionPlan.name} />
              )}
            </div>
            <p className="text-muted-foreground">
              Created on {new Date(clinic.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate(`${ROUTES.CLINIC_EDIT}/${id}`)}
          >
            <Edit className="mr-2 h-4 w-4" />
            Edit
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate(ROUTES.CLINIC_ADMIN_CREATE.replace(':clinicId', id || ''))}
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Clinic Admin
          </Button>

          {clinic.isActive ? (
            <Button variant="destructive" onClick={handleSuspend}>
              <Pause className="mr-2 h-4 w-4" />
              Suspend
            </Button>
          ) : (
            <Button onClick={handleActivate}>
              <Play className="mr-2 h-4 w-4" />
              Activate
            </Button>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Doctors"
          value={0}
          icon={User}
          description="Active doctors"
        />
        <StatCard
          title="Receptionists"
          value={0}
          icon={Users}
          description="Active receptionists"
        />
        <StatCard
          title="Patients"
          value={0}
          icon={Building}
          description="Registered patients"
        />
        <StatCard
          title="Appointments"
          value={0}
          icon={CalendarDays}
          description="Total appointments"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Clinic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Clinic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{clinic.email}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium">{clinic.phone}</p>
              </div>
              {clinic.address && (
                <>
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium">
                      {clinic.address.street}, {clinic.address.city},{' '}
                      {clinic.address.state} {clinic.address.zipCode}
                    </p>
                  </div>
                </>
              )}
              {clinic.description && (
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="font-medium">{clinic.description}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Subscription Information */}
        <Card>
          <CardHeader>
            <CardTitle>Subscription Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {clinic.subscriptionPlan ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Plan</p>
                  <PlanBadge name={clinic.subscriptionPlan.name} />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Price</p>
                  <p className="font-medium">
                    ${(clinic.subscriptionPlan.price / 100).toFixed(2)}/mo
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Max Doctors</p>
                  <p className="font-medium">{clinic.subscriptionPlan.maxDoctors}</p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Monthly Appointments</p>
                  <p className="font-medium">
                    {clinic.subscriptionPlan.maxAppointmentsPerMonth}
                  </p>
                </div>
                {clinic.subscriptionPlan.description && (
                  <div>
                    <p className="text-sm text-muted-foreground">Features</p>
                    <ul className="mt-1 list-inside list-disc space-y-1">
                      {clinic.subscriptionPlan.features?.map((feature, i) => (
                        <li key={i} className="text-sm">
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">No active subscription</p>
            )}
          </CardContent>
        </Card>

        {/* Status Information */}
        <Card>
          <CardHeader>
            <CardTitle>Status Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Status</p>
              <StatusBadge status={clinic.isActive ? 'active' : 'suspended'} />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="font-medium">
                {new Date(clinic.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Last Updated</p>
              <p className="font-medium">
                {new Date(clinic.updatedAt).toLocaleDateString()}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Clinic Users */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Clinic Users</CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(ROUTES.CLINIC_ADMIN_CREATE.replace(':clinicId', id || ''))}
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Add User
          </Button>
        </CardHeader>
        <CardContent>
          {isLoadingUsers ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : clinicUsers && clinicUsers.length > 0 ? (
            <div className="space-y-3">
              {clinicUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                      <User className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">
                        {user.firstName} {user.lastName}
                      </p>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        {user.email}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm capitalize">{user.role.replace('_', ' ')}</span>
                    <StatusBadge status={user.isActive ? 'active' : 'suspended'} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Users className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-2 text-muted-foreground">No users assigned to this clinic</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-4"
                onClick={() => navigate(ROUTES.CLINIC_ADMIN_CREATE.replace(':clinicId', id || ''))}
              >
                <UserPlus className="mr-2 h-4 w-4" />
                Add First User
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}