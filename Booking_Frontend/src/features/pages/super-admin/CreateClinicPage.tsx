import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ROUTES } from '@/constants'
import { useCreateClinic } from '@/services/queries/useClinics'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { TextInput, SelectInput, Textarea } from '@/components/forms'

import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'

const SUBSCRIPTION_OPTIONS = [
  { value: 'FREE', label: 'Free' },
  { value: 'STARTER', label: 'Starter' },
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
]

const clinicSchema = z.object({
  clinicName: z
    .string()
    .min(2, 'Clinic name must be at least 2 characters')
    .max(100, 'Clinic name must be at most 100 characters'),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .max(80, 'Slug must be at most 80 characters')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug must contain only lowercase letters, numbers, and hyphens (no leading/trailing hyphens)'
    ),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(1, 'Phone is required'),
  address: z.string().min(1, 'Address is required'),
  subscriptionPlan: z.enum(['FREE', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE']).optional(),
})



type ClinicFormData = z.infer<typeof clinicSchema>

export default function CreateClinicPage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const createClinic = useCreateClinic()

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ClinicFormData>({
    resolver: zodResolver(clinicSchema),
    defaultValues: {
      clinicName: '',
      slug: '',
      email: '',
      phone: '',
      address: '',
      subscriptionPlan: 'FREE',
    },
  })

  // Auto-generate slug from clinic name
  const clinicNameValue = watch('clinicName')
  const subscriptionPlanValue = watch('subscriptionPlan')

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80)
  }

  useEffect(() => {
    if (clinicNameValue) {
      setValue('slug', generateSlug(clinicNameValue), { shouldValidate: false })
    }
  }, [clinicNameValue, setValue])

  const onSubmit = async (data: ClinicFormData) => {
    setIsSubmitting(true)
    try {
      const createdClinic = await createClinic.mutateAsync({
        name: data.clinicName.trim(),
        slug: data.slug,
        email: data.email.trim(),
        phone: data.phone.trim(),
        address: {
          street: data.address.trim(),
          city: '',
          state: '',
          zipCode: '',
          country: '',
        },
        plan: data.subscriptionPlan,
      })
      
      toast.success('Clinic created successfully. Now adding clinic admin...')
      // Redirect to clinic admin creation page
      navigate(ROUTES.CLINIC_ADMIN_CREATE.replace(':clinicId', createdClinic.id))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || 'Failed to create clinic'
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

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
          <CardTitle>Create New Clinic</CardTitle>
          <CardDescription>
            Fill in the clinic details to create a new clinic. You'll add the clinic admin in the next step.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <TextInput
              label="Clinic Name"
              placeholder="e.g., Sunrise Dental Clinic"
              error={errors.clinicName?.message}
              {...register('clinicName')}
            />

            <TextInput
              label="Slug"
              placeholder="e.g., sunrise-dental"
              error={errors.slug?.message}
              {...register('slug')}
            />

            <div className="grid grid-cols-2 gap-4">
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
            </div>

            <Textarea
              label="Address"
              placeholder="123 Street Name, City, State, ZIP"
              error={errors.address?.message}
              {...register('address')}
            />

            <SelectInput
              label="Subscription Plan"
              placeholder="Select subscription plan"
              options={SUBSCRIPTION_OPTIONS}
              error={errors.subscriptionPlan?.message}
              name="subscriptionPlan"
              value={subscriptionPlanValue}
              onValueChange={(value) => 
                setValue('subscriptionPlan', value as any, { shouldDirty: true, shouldValidate: true })
              }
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
                Create Clinic
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}