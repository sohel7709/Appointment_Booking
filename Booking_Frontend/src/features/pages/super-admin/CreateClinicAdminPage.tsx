import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { ArrowLeft, Loader2 } from 'lucide-react'

import { ROUTES } from '@/constants'
import { useCreateClinicAdmin, useClinicAdmin } from '@/services/queries/useClinicAdmins'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { TextInput } from '@/components/forms'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const clinicAdminSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50, 'Max 50 characters'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Max 50 characters'),
  email: z.string().min(1, 'Email is required').email('Please enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type ClinicAdminFormData = z.infer<typeof clinicAdminSchema>

export default function CreateClinicAdminPage() {
  const navigate = useNavigate()
  const { clinicId } = useParams()

  const { data: existingAdmin, isLoading: isLoadingAdmin } = useClinicAdmin(clinicId || '')
  const createClinicAdmin = useCreateClinicAdmin()

  const [confirmOpen, setConfirmOpen] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<ClinicAdminFormData>({
    resolver: zodResolver(clinicAdminSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
    },
  })

  const submitting = createClinicAdmin.isPending

  useEffect(() => {
    if (existingAdmin) {
      reset({
        firstName: existingAdmin.firstName || '',
        lastName: existingAdmin.lastName || '',
        email: existingAdmin.email || '',
        password: '',
      })
    }
  }, [existingAdmin, reset])

  const isExisting = !!existingAdmin

  const onSubmit = async (data: ClinicAdminFormData) => {
    if (!clinicId) return

    try {
      await createClinicAdmin.mutateAsync({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.trim(),
        password: data.password,
        clinicId,
      })

      toast.success(isExisting ? 'Clinic admin updated successfully' : 'Clinic admin created successfully')
      navigate(ROUTES.CLINIC_DETAIL.replace(':id', clinicId))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Failed to create clinic admin'
      toast.error(errorMessage)
    }
  }

  const passwordValue = watch('password')

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate(ROUTES.CLINICS)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{isExisting ? 'Edit Clinic Admin' : 'Add Clinic Admin'}</CardTitle>
          <CardDescription>
            {isExisting
              ? 'Update or re-create clinic admin credentials. The password field can be used to set a new password.'
              : 'Create an admin user for this clinic (ID + password)'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isLoadingAdmin ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                // If existing admin is present, we still allow submit ("if already then link")
                e.preventDefault()
                setConfirmOpen(true)
              }}
              className="space-y-4"
            >
              <TextInput
                label="First Name"
                placeholder="First name"
                error={errors.firstName?.message}
                {...register('firstName')}
              />

              <TextInput
                label="Last Name"
                placeholder="Last name"
                error={errors.lastName?.message}
                {...register('lastName')}
              />

              <TextInput
                label="Email"
                type="email"
                placeholder="admin@clinic.com"
                error={errors.email?.message}
                {...register('email')}
              />

              <TextInput
                label="Password"
                type="password"
                placeholder={isExisting ? 'Enter a new password (min 8 chars)' : 'Min 8 characters'}
                error={errors.password?.message}
                {...register('password')}
              />

              <div className="flex justify-end gap-4 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(ROUTES.CLINIC_DETAIL.replace(':id', clinicId || ''))}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={!passwordValue || submitting}
                  onClick={handleSubmit(onSubmit)}
                >
                  {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isExisting ? 'Save' : 'Create'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm</DialogTitle>
            <DialogDescription>
              {isExisting
                ? 'Proceed to create/update the clinic admin credentials and link with backend.'
                : 'Proceed to create the clinic admin credentials.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} type="button">
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                // Trigger real submit using RHF.
                void handleSubmit(onSubmit)()
                setConfirmOpen(false)
              }}
              disabled={submitting}
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

