import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui'
import { TextInput, SelectInput } from '@/components/forms'
import { ROUTES } from '@/constants'
import { useAuthStore } from '@/store'
import { toast } from 'sonner'
import { Stethoscope, Eye, EyeOff, ArrowRight, CheckCircle2, ArrowLeft } from 'lucide-react'

type RegisterRole = 'patient' | 'doctor' | 'receptionist' | 'clinic_admin'

const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
  role: z.enum(['patient', 'doctor', 'receptionist', 'clinic_admin']),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
})

type RegisterFormData = z.infer<typeof registerSchema>

const roleOptions = [
  { value: 'patient', label: 'Patient' },
  { value: 'doctor', label: 'Doctor' },
  { value: 'receptionist', label: 'Receptionist' },
  { value: 'clinic_admin', label: 'Clinic Admin' },
]

const benefits = [
  'Manage appointments effortlessly',
  'Real-time notifications & reminders',
  'Secure patient data management',
  'Multi-clinic support',
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register: registerUser, isLoading } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'patient' as RegisterRole },
  })

  const onSubmit = async (data: RegisterFormData): Promise<void> => {
    try {
      await registerUser({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: data.role,
      })
      toast.success('Account created!', {
        description: 'Welcome to ClinicFlow. Please sign in.',
      })
      navigate(ROUTES.LOGIN)
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Registration failed. Please try again.'
      toast.error('Registration failed', { description: message })
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-[40%] flex-col relative overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700">
        <div className="absolute inset-0 bg-dots opacity-10" />
        <div className="absolute -top-20 -left-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />

        <div className="relative flex flex-col h-full p-10">
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 border border-white/20">
              <Stethoscope className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold text-white">ClinicFlow</span>
              <p className="text-xs text-white/60">Healthcare Platform</p>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center gap-8 mt-12">
            <div className="animate-fade-in-up delay-100">
              <h1 className="text-3xl font-bold text-white leading-tight">
                Join thousands of
                <br />
                <span className="text-white/80">healthcare professionals</span>
              </h1>
              <p className="mt-3 text-white/70 text-sm leading-relaxed max-w-xs">
                Create your free account and start managing your clinic more efficiently today.
              </p>
            </div>

            <div className="space-y-3 animate-fade-in-up delay-200">
              {benefits.map((b, i) => (
                <div key={b} className="flex items-center gap-3" style={{ animationDelay: `${200 + i * 60}ms` }}>
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-sm text-white/80">{b}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto pt-8 border-t border-white/10 animate-fade-in-up delay-300">
            <p className="text-xs text-white/50 text-center">
              By signing up you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 bg-background overflow-y-auto">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-6 lg:hidden">
            <div className="h-9 w-9 grid place-items-center rounded-xl bg-brand-gradient shadow-brand">
              <Stethoscope className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold">ClinicFlow</span>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight">Create your account</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Fill in the details below to get started</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <TextInput
                label="First name"
                placeholder="John"
                error={errors.firstName?.message}
                {...register('firstName')}
              />
              <TextInput
                label="Last name"
                placeholder="Doe"
                error={errors.lastName?.message}
                {...register('lastName')}
              />
            </div>

            <TextInput
              label="Email address"
              type="email"
              placeholder="john@example.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <TextInput
              label="Phone (optional)"
              type="tel"
              placeholder="+1 (555) 123-4567"
              error={errors.phone?.message}
              {...register('phone')}
            />

            <SelectInput
              label="I am a"
              options={roleOptions}
              error={errors.role?.message}
              {...register('role')}
            />

            <div className="relative">
              <TextInput
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="At least 8 characters"
                error={errors.password?.message}
                {...register('password')}
              />
              <button
                type="button"
                className="absolute right-3 top-[34px] text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <TextInput
              label="Confirm password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Repeat your password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button
              type="submit"
              className="w-full h-11 gap-2 text-base font-semibold mt-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Creating account…
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to={ROUTES.LOGIN} className="text-primary font-medium hover:underline inline-flex items-center gap-1">
              <ArrowLeft className="h-3 w-3" />
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
