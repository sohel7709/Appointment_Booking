import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AxiosError } from 'axios'
import { ROUTES } from '@/constants'
import { useCreatePatient, useUpdatePatient, usePatient } from '@/services/queries/usePatients'
import { useAuthStore } from '@/store'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui'
import { TextInput } from '@/components/forms'
import { toast } from 'sonner'
import { Loader2, ArrowLeft, CalendarDays } from 'lucide-react'
import { cn } from '@/utils/helpers'

const patientSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name must be less than 200 characters'),
  mobile: z.string().min(10, 'Valid mobile number is required').max(15, 'Mobile must be less than 15 characters'),
  email: z.string().email('Please enter a valid email').optional().or(z.literal('')),
  gender: z.enum(['male', 'female', 'other']).optional(),
  dob: z.string().optional(),
  notes: z.string().optional(),
})

type PatientFormData = z.infer<typeof patientSchema>

export default function CreatePatientPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditMode = !!id
  const { user } = useAuthStore()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // DOB dropdown state
  const [dobDay, setDobDay] = useState('')
  const [dobMonth, setDobMonth] = useState('')
  const [dobYear, setDobYear] = useState('')

  const createPatient = useCreatePatient()
  const updatePatient = useUpdatePatient()
  const { data: existingPatient, isLoading: isLoadingPatient } = usePatient(id || '', {
    enabled: isEditMode,
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: '',
      mobile: '',
      email: '',
      gender: undefined,
      dob: '',
      notes: '',
    },
  })

  // Populate form in edit mode
  useEffect(() => {
    if (existingPatient) {
      reset({
        name: existingPatient.name,
        mobile: existingPatient.mobile,
        email: existingPatient.email || '',
        gender: existingPatient.gender,
        dob: existingPatient.dob || '',
        notes: existingPatient.notes || '',
      })
    }
  }, [existingPatient, reset])

  // Parse DOB parts when editing existing patient
  useEffect(() => {
    if (existingPatient?.dob) {
      const [y, m, d] = existingPatient.dob.split('-')
      setDobYear(y || '')
      setDobMonth(m ? String(parseInt(m)) : '')
      setDobDay(d ? String(parseInt(d)) : '')
    }
  }, [existingPatient])

  // Compose dob when parts change
  useEffect(() => {
    if (dobDay && dobMonth && dobYear) {
      const mm = dobMonth.padStart(2, '0')
      const dd = dobDay.padStart(2, '0')
      setValue('dob', `${dobYear}-${mm}-${dd}`)
    } else {
      setValue('dob', '')
    }
  }, [dobDay, dobMonth, dobYear, setValue])

  const onSubmit = async (data: PatientFormData) => {
    setIsSubmitting(true)
    try {
      if (isEditMode) {
        await updatePatient.mutateAsync({
          id: id as string,
          clinicId: user?.clinicId || '',
          name: data.name,
          mobile: data.mobile,
          email: data.email || undefined,
          gender: data.gender || undefined,
          dob: data.dob || undefined,
          notes: data.notes || undefined,
        })
        toast.success('Patient updated successfully')
        navigate(`${ROUTES.PATIENTS}/${id}`)
      } else {
        await createPatient.mutateAsync({
          clinicId: user?.clinicId || '',
          name: data.name,
          mobile: data.mobile,
          email: data.email || undefined,
          gender: data.gender || undefined,
          dob: data.dob || undefined,
          notes: data.notes || undefined,
        })
        toast.success('Patient created successfully')
        navigate(ROUTES.PATIENTS)
      }
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        toast.error(
          error.response.data?.message ||
            'Another patient already uses this mobile number'
        )
      } else {
        toast.error(isEditMode ? 'Failed to update patient' : 'Failed to create patient')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const backTo = isEditMode ? `${ROUTES.PATIENTS}/${id}` : ROUTES.PATIENTS

  if (isEditMode && isLoadingPatient) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-6 px-0 sm:px-0">
      {/* Back button */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 rounded-xl" onClick={() => navigate(backTo)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-xl font-bold">{isEditMode ? 'Edit Patient' : 'New Patient'}</h2>
      </div>

      {/* Form card — full-width on mobile, max-w-lg centered on desktop */}
      <Card className="rounded-2xl border border-border/60 bg-card w-full">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="icon-gradient-blue flex h-9 w-9 items-center justify-center rounded-xl shrink-0">
              <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <CardTitle className="text-base">{isEditMode ? 'Edit Patient' : 'Patient Information'}</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isEditMode
                  ? 'Update the patient information below'
                  : 'Fill in the details to create a new patient record'}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <TextInput
              label="Full Name"
              placeholder="John Doe"
              error={errors.name?.message}
              {...register('name')}
            />

            <TextInput
              label="Mobile Number"
              type="tel"
              placeholder="9876543210"
              error={errors.mobile?.message}
              {...register('mobile')}
            />

            <TextInput
              label="Email (Optional)"
              type="email"
              placeholder="john.doe@example.com"
              error={errors.email?.message}
              {...register('email')}
            />

            {/* Gender pill toggles — h-11 minimum */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Gender</label>
              <div className="flex gap-2">
                {(['male', 'female', 'other'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setValue('gender', g, { shouldValidate: true })}
                    className={cn(
                      'flex-1 h-11 rounded-xl border text-sm font-medium capitalize transition-all',
                      watch('gender') === g
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border/70 text-muted-foreground hover:border-border hover:text-foreground'
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Date of Birth — 3-dropdown picker, h-11 each */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                Date of Birth (Optional)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {/* Day */}
                <select
                  value={dobDay}
                  onChange={(e) => setDobDay(e.target.value)}
                  className="h-11 rounded-xl border border-border/70 bg-background px-2 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                >
                  <option value="">Day</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={String(d)}>{d}</option>
                  ))}
                </select>
                {/* Month */}
                <select
                  value={dobMonth}
                  onChange={(e) => setDobMonth(e.target.value)}
                  className="h-11 rounded-xl border border-border/70 bg-background px-2 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                >
                  <option value="">Month</option>
                  {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => (
                    <option key={i} value={String(i + 1)}>{m}</option>
                  ))}
                </select>
                {/* Year */}
                <select
                  value={dobYear}
                  onChange={(e) => setDobYear(e.target.value)}
                  className="h-11 rounded-xl border border-border/70 bg-background px-2 text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                >
                  <option value="">Year</option>
                  {Array.from(
                    { length: new Date().getFullYear() - 1940 + 1 },
                    (_, i) => new Date().getFullYear() - i
                  ).map((y) => (
                    <option key={y} value={String(y)}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Notes (Optional)</label>
              <textarea
                className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
                rows={3}
                placeholder="Any additional notes..."
                {...register('notes')}
              />
            </div>

            {/* Submit / Cancel — full-width on mobile, auto on sm+ */}
            <div className="flex flex-col gap-3 pt-4 sm:flex-row-reverse">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 rounded-xl sm:w-auto sm:flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0"
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? 'Save Changes' : 'Create Patient'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full h-12 rounded-xl sm:w-auto"
                onClick={() => navigate(backTo)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
