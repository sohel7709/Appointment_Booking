import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui'
import { TextInput } from '@/components/forms'
import { ROUTES, ROLE_ROUTES } from '@/constants'
import { useAuthStore } from '@/store'
import { toast } from 'sonner'
import {
  Stethoscope,
  Eye,
  EyeOff,
  Shield,
  Clock,
  Users,
  CalendarCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react'
import { cn } from '@/utils'

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(100),
})

type LoginFormData = z.infer<typeof loginSchema>

const features = [
  { icon: CalendarCheck, title: 'Smart Scheduling', desc: 'AI-powered appointment management' },
  { icon: Users, title: 'Multi-role Access', desc: 'Doctors, staff, and patients in one place' },
  { icon: Shield, title: 'Secure & Compliant', desc: 'Enterprise-grade data protection' },
  { icon: Clock, title: 'Real-time Updates', desc: 'Live notifications and status tracking' },
]

const demoCredentials = [
  { role: 'Super Admin', email: 'superadmin@booking.local', password: 'SuperAdmin123!', color: 'from-indigo-500 to-violet-500' },
  { role: 'Clinic Admin', email: 'clinicadmin@clinic1.local', password: 'ClinicAdmin123!', color: 'from-sky-500 to-blue-500' },
  { role: 'Doctor', email: 'doctor@clinic1.local', password: 'Doctor123!', color: 'from-emerald-500 to-teal-500' },
  { role: 'Receptionist', email: 'receptionist@clinic1.local', password: 'Reception123!', color: 'from-amber-500 to-orange-500' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isLoading } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const [activeDemo, setActiveDemo] = useState<number | null>(null)

  const from = location.state?.from?.pathname

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data)
      toast.success('Welcome back!', {
        description: 'You have successfully signed in.',
        icon: <CheckCircle2 className="h-4 w-4 text-success" />,
      })
      const { user } = useAuthStore.getState()
      const role = user?.role?.toLowerCase?.() as string
      const roleTarget = role ? (ROLE_ROUTES[role as keyof typeof ROLE_ROUTES]?.[0] as string | undefined) : undefined
      const targetPath = from && from !== '/' ? from : roleTarget || ROUTES.LOGIN
      navigate(targetPath, { replace: true })
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Invalid email or password. Please try again.'
      toast.error('Sign in failed', { description: message })
    }
  }

  const fillDemo = (cred: typeof demoCredentials[0], idx: number) => {
    setActiveDemo(idx)
    setValue('email', cred.email)
    setValue('password', cred.password)
  }

  return (
    <div className="flex min-h-screen">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-[45%] flex-col relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-dots opacity-10" />
        <div className="absolute -top-20 -left-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-white/3 blur-3xl" />

        {/* Content */}
        <div className="relative flex flex-col h-full p-10">
          {/* Logo */}
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20">
              <Stethoscope className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold text-white">ClinicFlow</span>
              <p className="text-xs text-white/60">Healthcare Platform</p>
            </div>
          </div>

          {/* Hero */}
          <div className="flex-1 flex flex-col justify-center gap-8 mt-12">
            <div className="animate-fade-in-up delay-100">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white/90 border border-white/20 mb-4">
                <Sparkles className="h-3 w-3" />
                Modern Healthcare Management
              </div>
              <h1 className="text-4xl font-bold text-white leading-tight">
                Streamline your
                <br />
                <span className="text-white/80">clinic operations</span>
              </h1>
              <p className="mt-3 text-white/70 text-base leading-relaxed max-w-sm">
                The all-in-one platform for managing appointments, staff, patients, and clinic analytics.
              </p>
            </div>

            {/* Features */}
            <div className="grid gap-3 animate-fade-in-up delay-200">
              {features.map((f) => (
                <div
                  key={f.title}
                  className="flex items-center gap-4 rounded-2xl bg-white/8 border border-white/10 px-4 py-3 backdrop-blur-sm"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <f.icon className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{f.title}</p>
                    <p className="text-xs text-white/60">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom stats */}
          <div className="mt-auto pt-8 border-t border-white/10 animate-fade-in-up delay-300">
            <div className="grid grid-cols-3 gap-4 text-center">
              {[
                { value: '10K+', label: 'Appointments' },
                { value: '500+', label: 'Clinics' },
                { value: '99.9%', label: 'Uptime' },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-bold text-white">{s.value}</p>
                  <p className="text-xs text-white/60 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 bg-background">
        <div className="w-full max-w-[400px] animate-fade-in-up">
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="h-9 w-9 grid place-items-center rounded-xl bg-brand-gradient shadow-brand">
              <Stethoscope className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold">ClinicFlow</span>
          </div>

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Sign in to your account
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Enter your credentials to access the dashboard
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <TextInput
              label="Email address"
              type="email"
              placeholder="you@clinic.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <div className="relative">
              <TextInput
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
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

            <div className="flex items-center justify-end">
              <Link
                to={ROUTES.FORGOT_PASSWORD}
                className="text-sm text-primary hover:text-primary/80 font-medium transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              className="w-full h-11 gap-2 text-base font-semibold"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link to={ROUTES.REGISTER} className="text-primary font-medium hover:underline">
              Create one
            </Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-8 rounded-2xl border border-border/60 bg-muted/30 overflow-hidden">
            <div className="px-4 py-3 border-b border-border/60">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Demo Accounts — click to fill
              </p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-border/60 p-px">
              {demoCredentials.map((cred, idx) => (
                <button
                  key={cred.role}
                  type="button"
                  onClick={() => fillDemo(cred, idx)}
                  className={cn(
                    'flex flex-col items-start gap-1 bg-card p-3 text-left transition-all',
                    'hover:bg-accent/50 active:scale-[0.98]',
                    activeDemo === idx && 'ring-1 ring-primary/40 bg-primary/5'
                  )}
                >
                  <div className={cn('h-5 w-5 rounded-md bg-gradient-to-br', cred.color)} />
                  <span className="text-xs font-semibold text-foreground">{cred.role}</span>
                  <span className="text-[10px] text-muted-foreground font-mono truncate w-full">
                    {cred.email.split('@')[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
