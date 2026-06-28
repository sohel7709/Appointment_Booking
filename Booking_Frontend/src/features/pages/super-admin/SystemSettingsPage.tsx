import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { apiClient, API_ENDPOINTS } from '@/services/api'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { TextInput } from '@/components/forms'
import { ErrorState } from '@/components/feedback'
import { toast } from 'sonner'
import { Loader2, Save } from 'lucide-react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/constants'
import type { ApiResponse } from '@/types'

const settingsSchema = z.object({
  companyName: z.string().min(1, 'Company name is required').max(200, 'Company name must be less than 200 characters'),
  supportEmail: z.string().min(1, 'Support email is required').email('Please enter a valid email address'),
  supportPhone: z.string().min(1, 'Support phone is required').max(20, 'Phone must be less than 20 characters'),
})

type SettingsFormData = z.infer<typeof settingsSchema>

interface SystemSettings {
  companyName: string
  supportEmail: string
  supportPhone: string
}

export default function SystemSettingsPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { data: settings, isLoading, error } = useQuery({
    queryKey: QUERY_KEYS.SETTINGS,
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<SystemSettings>>(
        API_ENDPOINTS.ADMIN.SETTINGS
      )
      return response.data.data
    },
    retry: 1,
  })

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: SystemSettings) => {
      const response = await apiClient.put<ApiResponse<SystemSettings>>(
        API_ENDPOINTS.ADMIN.SETTINGS,
        data
      )
      return response.data.data
    },
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      companyName: '',
      supportEmail: '',
      supportPhone: '',
    },
  })

  useEffect(() => {
    if (settings) {
      reset({
        companyName: settings.companyName || '',
        supportEmail: settings.supportEmail || '',
        supportPhone: settings.supportPhone || '',
      })
    }
  }, [settings, reset])

  const onSubmit = async (data: SettingsFormData) => {
    setIsSubmitting(true)
    try {
      await updateSettingsMutation.mutateAsync(data)
      toast.success('Settings updated successfully')
    } catch {
      toast.error('Failed to update settings')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load system settings"
        message="The system settings endpoint returned an error. Please try again later."
      />
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold">System Settings</h2>
        <p className="text-muted-foreground">
          Configure global platform settings
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General Settings</CardTitle>
          <CardDescription>
            Manage platform-wide configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <TextInput
              label="Company Name"
              placeholder="Enter company name"
              error={errors.companyName?.message}
              {...register('companyName')}
            />

            <TextInput
              label="Support Email"
              type="email"
              placeholder="support@example.com"
              error={errors.supportEmail?.message}
              {...register('supportEmail')}
            />

            <TextInput
              label="Support Phone"
              type="tel"
              placeholder="+1 234 567 8900"
              error={errors.supportPhone?.message}
              {...register('supportPhone')}
            />

            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}