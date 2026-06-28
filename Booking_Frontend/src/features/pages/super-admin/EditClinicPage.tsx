import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ROUTES } from '@/constants'
import { useUpdateClinic, useClinic } from '@/services/queries/useClinics'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { TextInput, Textarea, SelectInput } from '@/components/forms'


import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'

const clinicSchema = z.object({
  name: z.string().min(2, 'Clinic name is required').max(100, 'Name must be between 2 and 100 characters'),
  slug: z
    .string()
    .min(3, 'Slug is required')
    .max(80, 'Slug must be between 3 and 80 characters')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug must contain only lowercase letters, numbers, and hyphens (no leading/trailing hyphens)'
    ),
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  address: z.string().min(1, 'Address is required').max(300, 'Address must be at most 300 characters'),
  subscriptionPlan: z
    .string()
    .min(1, 'Subscription plan is required')
    .max(50, 'Subscription plan is invalid'),
})

type ClinicFormData = z.infer<typeof clinicSchema>

const SUBSCRIPTION_OPTIONS = [
  { value: 'FREE', label: 'Free' },
  { value: 'STARTER', label: 'Starter' },
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
]

export default function EditClinicPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [isSubmitting, setIsSubmitting] = useState(false)


  const { data: clinic, isLoading: isLoadingClinic } = useClinic(id || '')
  const updateClinic = useUpdateClinic()

  const selectedSubscriptionPlan = clinic ? (clinic as any).subscriptionPlan?.name || '' : ''

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<ClinicFormData>({

    resolver: zodResolver(clinicSchema),
    defaultValues: {
      name: '',
      slug: '',
      email: '',
      phone: '',
      address: '',
    },
  })


  // Reset form with clinic data when loaded
  useEffect(() => {
    if (clinic) {
      const subscriptionPlan = (clinic as any).subscriptionPlan?.name
      reset({
        name: clinic.name || '',
        slug: (clinic as any).slug || '',
        email: clinic.email || '',
        phone: clinic.phone || '',
        address:
          typeof clinic.address === 'string'
            ? clinic.address
            : clinic.address?.street || '',
        subscriptionPlan: subscriptionPlan || '',
      })
      if (subscriptionPlan) setValue('subscriptionPlan', subscriptionPlan)
    }
  }, [clinic, reset, setValue])



  const onSubmit = async (data: ClinicFormData) => {
    if (!id) return

    setIsSubmitting(true)
    try {
      await updateClinic.mutateAsync({
        id,
        name: data.name.trim(),
        slug: data.slug,
        email: data.email.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        subscriptionPlan: data.subscriptionPlan,
      })

      toast.success('Clinic updated successfully')
      navigate(ROUTES.CLINICS)
    } catch {
      toast.error('Failed to update clinic')
    } finally {
      setIsSubmitting(false)
    }
  }


  if (isLoadingClinic) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!clinic && !isLoadingClinic) {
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate(ROUTES.CLINICS)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit Clinic</CardTitle>
          <CardDescription>
            Update the clinic information below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <TextInput
              label="Clinic Name"
              placeholder="Enter clinic name"
              error={errors.name?.message}
              {...register('name')}
            />

            <TextInput
              label="Slug"
              placeholder="clinic-name"
              error={errors.slug?.message}
              {...register('slug')}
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

            <div className="grid grid-cols-1 gap-4">
              <SelectInput
                label="Subscription Plan"
                placeholder="Select subscription plan"
                options={SUBSCRIPTION_OPTIONS}
                value={selectedSubscriptionPlan}
                error={errors.subscriptionPlan?.message}
                onValueChange={(value: string) => {
                  setValue('subscriptionPlan', value, { shouldDirty: true, shouldValidate: true })
                }}
              />
            </div>


            <Textarea
              label="Address"
              placeholder="Enter clinic address"
              error={errors.address?.message}
              {...register('address')}
            />

            <input type="hidden" {...register('subscriptionPlan')} />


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
                Update Clinic
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}