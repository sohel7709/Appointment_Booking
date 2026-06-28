import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ROUTES } from '@/constants'
import { useCreateClinic, useUpdateClinic, useClinic } from '@/services/queries/useClinics'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { TextInput, Textarea } from '@/components/forms'
import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'

const clinicSchema = z.object({
  name: z.string().min(1, 'Clinic name is required').max(100, 'Name must be less than 100 characters'),
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  phone: z.string().min(1, 'Phone number is required').max(20, 'Phone must be less than 20 characters'),
  street: z.string().min(1, 'Street address is required').max(200, 'Street must be less than 200 characters'),
  city: z.string().min(1, 'City is required').max(100, 'City must be less than 100 characters'),
  state: z.string().min(1, 'State is required').max(100, 'State must be less than 100 characters'),
  zipCode: z.string().min(1, 'Zip code is required').max(20, 'Zip code must be less than 20 characters'),
  country: z.string().min(1, 'Country is required').max(100, 'Country must be less than 100 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
})

type ClinicFormData = z.infer<typeof clinicSchema>

interface ClinicFormPageProps {
  isEdit?: boolean
}

export default function ClinicFormPage({ isEdit = false }: ClinicFormPageProps) {
  const navigate = useNavigate()
  const { id } = useParams()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const createClinic = useCreateClinic()
  const updateClinic = useUpdateClinic()

  const { data: clinic, isLoading: isLoadingClinic } = useClinic(id || '', {
    enabled: isEdit && !!id,
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ClinicFormData>({
    resolver: zodResolver(clinicSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
      description: '',
    },
  })

  // Reset form when clinic data is loaded
  if (isEdit && clinic && !isLoadingClinic) {
    reset({
      name: clinic.name,
      email: clinic.email,
      phone: clinic.phone,
      street: clinic.address?.street || '',
      city: clinic.address?.city || '',
      state: clinic.address?.state || '',
      zipCode: clinic.address?.zipCode || '',
      country: clinic.address?.country || '',
      description: clinic.description || '',
    })
  }

  const onSubmit = async (data: ClinicFormData) => {
    setIsSubmitting(true)
    try {
      const clinicData = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        address: {
          street: data.street,
          city: data.city,
          state: data.state,
          zipCode: data.zipCode,
          country: data.country,
        },
        description: data.description,
      }

      if (isEdit && id) {
        await updateClinic.mutateAsync({ ...clinicData, id })
        toast.success('Clinic updated successfully')
      } else {
        await createClinic.mutateAsync(clinicData)
        toast.success('Clinic created successfully')
      }
      navigate(ROUTES.CLINICS)
    } catch {
      toast.error(isEdit ? 'Failed to update clinic' : 'Failed to create clinic')
    } finally {
      setIsSubmitting(false)
    }
  }

  const isLoading = isEdit && isLoadingClinic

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
          <CardTitle>{isEdit ? 'Edit Clinic' : 'Add New Clinic'}</CardTitle>
          <CardDescription>
            {isEdit
              ? 'Update the clinic information below'
              : 'Fill in the clinic information to create a new clinic'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <TextInput
                label="Clinic Name"
                placeholder="Enter clinic name"
                error={errors.name?.message}
                {...register('name')}
              />

              <TextInput
                label="Email"
                type="email"
                placeholder="clinic@example.com"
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

              <div className="space-y-4">
                <h3 className="text-lg font-medium">Address</h3>

                <TextInput
                  label="Street Address"
                  placeholder="123 Main Street"
                  error={errors.street?.message}
                  {...register('street')}
                />

                <div className="grid grid-cols-2 gap-4">
                  <TextInput
                    label="City"
                    placeholder="New York"
                    error={errors.city?.message}
                    {...register('city')}
                  />

                  <TextInput
                    label="State"
                    placeholder="NY"
                    error={errors.state?.message}
                    {...register('state')}
                  />

                  <TextInput
                    label="Zip Code"
                    placeholder="10001"
                    error={errors.zipCode?.message}
                    {...register('zipCode')}
                  />

                  <TextInput
                    label="Country"
                    placeholder="USA"
                    error={errors.country?.message}
                    {...register('country')}
                  />
                </div>
              </div>

              <Textarea
                label="Description"
                placeholder="Enter clinic description (optional)"
                error={errors.description?.message}
                {...register('description')}
              />

              <div className="flex justify-end gap-4 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(ROUTES.CLINICS)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isEdit ? 'Update Clinic' : 'Create Clinic'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}