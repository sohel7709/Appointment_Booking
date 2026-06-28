import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import axios from 'axios'
import { ROUTES } from '@/constants'
import {
  useSubscriptionPlan,
  useCreateSubscriptionPlan,
  useUpdateSubscriptionPlan,
} from '@/services/queries/useSubscriptions'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Input,
  Label,
  Textarea,
} from '@/components/ui'
import { Skeleton } from '@/components/feedback'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Loader2,
  Plus,
  X,
  CreditCard,
  Users,
  CalendarDays,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { cn } from '@/utils'
import type { BillingCycle } from '@/types'

const BILLING_OPTIONS: { value: BillingCycle; label: string; sublabel: string }[] = [
  { value: 'monthly',      label: 'Monthly',    sublabel: 'per month'    },
  { value: 'quarterly',    label: 'Quarterly',  sublabel: 'every 3 mo'  },
  { value: 'semi_annually',label: '6 Months',   sublabel: 'every 6 mo'  },
  { value: 'yearly',       label: 'Yearly',     sublabel: 'per year'     },
]

const planSchema = z.object({
  name: z.string().min(1, 'Plan name is required').max(100),
  description: z.string().min(1, 'Description is required').max(500),
  price: z.coerce.number().min(0, 'Price must be 0 or more'),
  billingCycle: z.enum(['monthly', 'quarterly', 'semi_annually', 'yearly']),
  maxDoctors: z.coerce
    .number({ invalid_type_error: 'Enter a number' })
    .int('Must be a whole number')
    .min(-1, 'Use -1 for unlimited'),
  maxAppointmentsPerMonth: z.coerce
    .number({ invalid_type_error: 'Enter a number' })
    .int('Must be a whole number')
    .min(-1, 'Use -1 for unlimited'),
  trialDays: z.coerce.number().int().min(0, 'Must be 0 or more'),
  isActive: z.boolean(),
})

type PlanFormData = z.infer<typeof planSchema>

function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return (
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      'Server error'
    )
  }
  if (err instanceof Error) return err.message
  return 'An unexpected error occurred'
}

export default function SubscriptionPlanFormPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id

  const [features, setFeatures] = useState<string[]>([])
  const [featureInput, setFeatureInput] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)

  const { data: existingPlan, isLoading: planLoading } = useSubscriptionPlan(id ?? '')
  const createPlan = useCreateSubscriptionPlan()
  const updatePlan = useUpdateSubscriptionPlan()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      billingCycle: 'monthly',
      maxDoctors: 5,
      maxAppointmentsPerMonth: 100,
      trialDays: 14,
      isActive: true,
    },
  })

  useEffect(() => {
    if (existingPlan) {
      reset({
        name: existingPlan.name,
        description: existingPlan.description,
        price: existingPlan.price,
        billingCycle: existingPlan.billingCycle ?? 'monthly',
        maxDoctors: existingPlan.maxDoctors,
        maxAppointmentsPerMonth: existingPlan.maxAppointmentsPerMonth,
        trialDays: existingPlan.trialDays ?? 0,
        isActive: existingPlan.isActive,
      })
      setFeatures(existingPlan.features ?? [])
    }
  }, [existingPlan, reset])

  const addFeature = () => {
    const trimmed = featureInput.trim()
    if (trimmed && !features.includes(trimmed)) {
      setFeatures((prev) => [...prev, trimmed])
      setFeatureInput('')
    }
  }

  const removeFeature = (f: string) => {
    setFeatures((prev) => prev.filter((x) => x !== f))
  }

  const onSubmit = async (values: PlanFormData) => {
    setSubmitError(null)
    try {
      const payload = { ...values, features }
      if (isEdit && id) {
        await updatePlan.mutateAsync({ id, ...payload })
        toast.success('Plan updated successfully')
      } else {
        await createPlan.mutateAsync(payload)
        toast.success('Plan created successfully')
      }
      navigate(ROUTES.SUBSCRIPTION_PLANS)
    } catch (err) {
      const msg = extractApiError(err)
      setSubmitError(msg)
      toast.error(isEdit ? 'Failed to update plan' : 'Failed to create plan', {
        description: msg,
      })
    }
  }

  const billingCycle = watch('billingCycle')
  const isActiveValue = watch('isActive')

  if (isEdit && planLoading) {
    return (
      <div className="space-y-4 max-w-2xl">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="animate-in-up">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 mb-4 -ml-2 text-muted-foreground hover:text-foreground"
          onClick={() => navigate(ROUTES.SUBSCRIPTION_PLANS)}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Plans
        </Button>
        <div className="inline-flex items-center gap-2 rounded-full bg-violet-50 dark:bg-violet-900/20 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-400 border border-violet-200/60 dark:border-violet-800/60 mb-2">
          <Sparkles className="h-3 w-3" />
          {isEdit ? 'Edit Plan' : 'New Plan'}
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          {isEdit ? `Edit "${existingPlan?.name}"` : 'Create Subscription Plan'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {isEdit ? 'Update the plan details below.' : 'Define a new plan for clinics to subscribe to.'}
        </p>
      </div>

      {/* API error banner */}
      {submitError && (
        <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 animate-in-up">
          <AlertCircle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-danger">Could not save plan</p>
            <p className="text-xs text-danger/80 mt-0.5">{submitError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Plan Details ─────────────────────────────────────── */}
        <Card className="animate-in-up">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              Plan Details
            </CardTitle>
            <CardDescription>Basic information about this subscription plan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="name">
                Plan Name <span className="text-danger">*</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g. Basic, Premium, Enterprise"
                className={cn('rounded-xl', errors.name && 'border-danger focus-visible:ring-danger/20')}
                {...register('name')}
              />
              {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="description">
                Description <span className="text-danger">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder="Brief description of what this plan includes..."
                className={cn('rounded-xl resize-none', errors.description && 'border-danger')}
                rows={3}
                {...register('description')}
              />
              {errors.description && <p className="text-xs text-danger">{errors.description.message}</p>}
            </div>

            {/* Price */}
            <div className="space-y-1.5">
              <Label htmlFor="price">
                Price (INR) <span className="text-danger">*</span>
              </Label>
              <div className="relative w-48">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="0.00"
                  className={cn('rounded-xl pl-7', errors.price && 'border-danger')}
                  {...register('price')}
                />
              </div>
              {errors.price && <p className="text-xs text-danger">{errors.price.message}</p>}
            </div>

            {/* Billing Cycle — 4 pill options */}
            <div className="space-y-2">
              <Label>
                Billing Cycle <span className="text-danger">*</span>
              </Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {BILLING_OPTIONS.map((opt) => {
                  const active = billingCycle === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setValue('billingCycle', opt.value)}
                      className={cn(
                        'flex flex-col items-center gap-0.5 rounded-xl border-2 px-3 py-3 text-sm font-medium transition-all',
                        active
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-border text-muted-foreground hover:border-primary/40 hover:bg-accent/40 hover:text-foreground'
                      )}
                    >
                      <span className="font-semibold">{opt.label}</span>
                      <span className={cn('text-xs', active ? 'text-primary/70' : 'text-muted-foreground/70')}>
                        {opt.sublabel}
                      </span>
                    </button>
                  )
                })}
              </div>
              {errors.billingCycle && (
                <p className="text-xs text-danger">{errors.billingCycle.message}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ── Usage Limits ──────────────────────────────────────── */}
        <Card className="animate-in-up">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Usage Limits
            </CardTitle>
            <CardDescription>Set -1 for unlimited access on any field.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="maxDoctors">
                  Max Doctors <span className="text-danger">*</span>
                </Label>
                <Input
                  id="maxDoctors"
                  type="number"
                  min={-1}
                  placeholder="-1 = unlimited"
                  className={cn('rounded-xl', errors.maxDoctors && 'border-danger')}
                  {...register('maxDoctors')}
                />
                {errors.maxDoctors && (
                  <p className="text-xs text-danger">{errors.maxDoctors.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="maxAppointmentsPerMonth">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Max Appts / Month
                  </span>
                </Label>
                <Input
                  id="maxAppointmentsPerMonth"
                  type="number"
                  min={-1}
                  placeholder="-1 = unlimited"
                  className={cn('rounded-xl', errors.maxAppointmentsPerMonth && 'border-danger')}
                  {...register('maxAppointmentsPerMonth')}
                />
                {errors.maxAppointmentsPerMonth && (
                  <p className="text-xs text-danger">{errors.maxAppointmentsPerMonth.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="trialDays">Free Trial Days</Label>
              <Input
                id="trialDays"
                type="number"
                min={0}
                placeholder="0 = no trial"
                className="rounded-xl w-40"
                {...register('trialDays')}
              />
              <p className="text-xs text-muted-foreground">
                Set to 0 to skip the trial period for this plan.
              </p>
              {errors.trialDays && (
                <p className="text-xs text-danger">{errors.trialDays.message}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ── Features ──────────────────────────────────────────── */}
        <Card className="animate-in-up">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              Features
            </CardTitle>
            <CardDescription>
              Bullet-point features shown to clinics on the plan card. Press Enter or click Add.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Unlimited appointments"
                className="rounded-xl flex-1"
                value={featureInput}
                onChange={(e) => setFeatureInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addFeature()
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="rounded-xl gap-1.5 shrink-0"
                onClick={addFeature}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {features.length > 0 ? (
              <ul className="space-y-2">
                {features.map((f) => (
                  <li
                    key={f}
                    className="group flex items-center justify-between rounded-xl border border-border/60 bg-accent/30 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                      {f}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFeature(f)}
                      className="text-muted-foreground hover:text-danger transition-colors ml-3 opacity-0 group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center py-6 text-center text-muted-foreground">
                <CheckCircle2 className="h-8 w-8 mb-2 opacity-20" />
                <p className="text-xs">No features added yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Status ────────────────────────────────────────────── */}
        <Card className="animate-in-up">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium text-sm">Plan Status</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isActiveValue
                  ? 'Active — visible and available for new subscriptions.'
                  : 'Inactive — hidden from new sign-ups.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setValue('isActive', !isActiveValue)}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/30',
                isActiveValue ? 'bg-primary' : 'bg-muted-foreground/30'
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform duration-200',
                  isActiveValue ? 'translate-x-5' : 'translate-x-0'
                )}
              />
            </button>
          </CardContent>
        </Card>

        {/* ── Actions ───────────────────────────────────────────── */}
        <div className="flex items-center gap-3 pt-2 pb-8">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={() => navigate(ROUTES.SUBSCRIPTION_PLANS)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="rounded-xl gap-2"
            disabled={isSubmitting || createPlan.isPending || updatePlan.isPending}
          >
            {(isSubmitting || createPlan.isPending || updatePlan.isPending) && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            {isEdit ? 'Save Changes' : 'Create Plan'}
          </Button>
        </div>
      </form>
    </div>
  )
}
