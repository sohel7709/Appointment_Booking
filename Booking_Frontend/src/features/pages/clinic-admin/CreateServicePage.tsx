import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ROUTES } from '@/constants'
import { useCreateService } from '@/services/queries/useServices'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { TextInput, SelectInput } from '@/components/forms'
import { toast } from 'sonner'
import { Loader2, ArrowLeft } from 'lucide-react'

const serviceSchema = z.object({
  name: z.string().min(1, 'Service name is required').max(100, 'Service name must be less than 100 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  category: z.string().min(1, 'Category is required'),
  duration: z.number({ invalid_type_error: 'Duration is required' }).min(1, 'Duration must be at least 1 minute').max(480, 'Duration must be less than 480 minutes'),
  price: z.number({ invalid_type_error: 'Price is required' }).min(0, 'Price must be at least 0'),
})

type ServiceFormData = z.infer<typeof serviceSchema>

const CATEGORY_OPTIONS = [
  { value: 'consultation', label: 'Consultation' },
  { value: 'procedure', label: 'Procedure' },
  { value: 'examination', label: 'Examination' },
  { value: 'other', label: 'Other' },
]

const DURATION_OPTIONS = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
]

export default function CreateServicePage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const createService = useCreateService()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ServiceFormData>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: '',
      description: '',
      category: '',
      duration: 30,
      price: 0,
    },
  })

  const onSubmit = async (data: ServiceFormData) => {
    setIsSubmitting(true)
    try {
      await createService.mutateAsync({
        name: data.name,
        description: data.description,
        category: data.category,
        duration: data.duration,
        price: data.price,
      })
      toast.success('Service created successfully')
      navigate(ROUTES.CLINIC_SERVICES)
    } catch {
      toast.error('Failed to create service')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate(ROUTES.CLINIC_SERVICES)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add New Service</CardTitle>
          <CardDescription>
            Create a new service offering for your clinic
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <TextInput
              label="Service Name"
              placeholder="e.g., General Consultation"
              error={errors.name?.message}
              {...register('name')}
            />

            <TextInput
              label="Description"
              placeholder="Describe the service..."
              error={errors.description?.message}
              {...register('description')}
            />

            <SelectInput
              label="Category"
              placeholder="Select a category"
              options={CATEGORY_OPTIONS}
              error={errors.category?.message}
              {...register('category')}
            />

            <SelectInput
              label="Duration"
              placeholder="Select duration"
              options={DURATION_OPTIONS}
              error={errors.duration?.message}
              {...register('duration', { valueAsNumber: true })}
            />

            <TextInput
              label="Price"
              type="number"
              placeholder="0.00"
              error={errors.price?.message}
              {...register('price', { valueAsNumber: true })}
            />

            <div className="flex justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(ROUTES.CLINIC_SERVICES)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Service
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}