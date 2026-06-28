import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ROUTES } from '@/constants'
import { useUpdateStaff, useStaffMember } from '@/services/queries/useStaff'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { TextInput, SelectInput } from '@/components/forms'
import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'

const staffSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100, 'First name must be less than 100 characters'),
  lastName: z.string().min(1, 'Last name is required').max(100, 'Last name must be less than 100 characters'),
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  phone: z.string().max(20, 'Phone must be less than 20 characters').optional(),
  role: z.string().min(1, 'Role is required'),
})

type StaffFormData = z.infer<typeof staffSchema>

const ROLE_OPTIONS = [
  { value: 'DOCTOR', label: 'Doctor' },
  { value: 'RECEPTIONIST', label: 'Receptionist' },
  { value: 'CLINIC_ADMIN', label: 'Clinic Admin' },
]

export default function EditStaffPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { data: staff, isLoading: isLoadingStaff } = useStaffMember(id || '')
  const updateStaff = useUpdateStaff()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
  } = useForm<StaffFormData>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      role: '',
    },
  })

  // Reset form with staff data when loaded
  useEffect(() => {
    if (staff) {
      reset({
        firstName: staff.firstName || '',
        lastName: staff.lastName || '',
        email: staff.email || '',
        phone: staff.phone || '',
        role: staff.role || '',
      })
    }
  }, [staff, reset])

  const onSubmit = async (data: StaffFormData) => {
    if (!id) return

    setIsSubmitting(true)
    try {
      await updateStaff.mutateAsync({
        id,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        role: data.role,
      })
      toast.success('Staff member updated successfully')
      navigate(ROUTES.STAFF)
    } catch {
      toast.error('Failed to update staff member')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoadingStaff) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!staff && !isLoadingStaff) {
    return (
      <div className="flex h-96 flex-col items-center justify-center">
        <p className="text-lg text-muted-foreground">Staff member not found</p>
        <Button onClick={() => navigate(ROUTES.STAFF)} className="mt-4">
          Back to Staff
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate(ROUTES.STAFF)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit Staff</CardTitle>
          <CardDescription>
            Update the staff member information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <TextInput
                label="First Name"
                placeholder="John"
                error={errors.firstName?.message}
                {...register('firstName')}
              />

              <TextInput
                label="Last Name"
                placeholder="Doe"
                error={errors.lastName?.message}
                {...register('lastName')}
              />
            </div>

            <TextInput
              label="Email"
              type="email"
              placeholder="john.doe@example.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <TextInput
              label="Phone"
              type="tel"
              placeholder="+1 234 567 8900"
              error={errors.phone?.message}
              {...register('phone')}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <SelectInput
                  label="Role"
                  placeholder="Select a role"
                  options={ROLE_OPTIONS}
                  error={errors.role?.message}
                  value={field.value}
                  onValueChange={field.onChange}
                />
              )}
            />

            <div className="flex justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(ROUTES.STAFF)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Staff
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}