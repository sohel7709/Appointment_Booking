import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui'
import { TextInput } from '@/components/forms'
import { ROUTES } from '@/constants'
import { toast } from 'sonner'
import { Stethoscope, ArrowLeft, Mail, ArrowRight, CheckCircle2 } from 'lucide-react'

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email'),
})

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  })

  const onSubmit = async (_data: ForgotPasswordFormData) => {
    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 1200))
    setIsLoading(false)
    setSent(true)
    toast.success('Reset link sent!', {
      description: 'Check your email inbox.',
    })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-[400px] animate-in-up">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="h-9 w-9 grid place-items-center rounded-xl bg-brand-gradient shadow-brand">
            <Stethoscope className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold">ClinicFlow</span>
        </div>

        {!sent ? (
          <>
            <div className="mb-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl icon-gradient-primary mb-4">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Forgot your password?</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                No worries — enter your email and we'll send you a reset link.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <TextInput
                label="Email address"
                type="email"
                placeholder="you@clinic.com"
                error={errors.email?.message}
                {...register('email')}
              />

              <Button
                type="submit"
                className="w-full h-11 gap-2 text-base font-semibold"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Sending…
                  </>
                ) : (
                  <>
                    Send Reset Link
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </>
        ) : (
          <div className="text-center animate-in-scale">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10 border border-success/30 mx-auto mb-4">
              <CheckCircle2 className="h-9 w-9 text-success" />
            </div>
            <h2 className="text-xl font-bold">Check your email</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              We sent a password reset link to{' '}
              <span className="font-medium text-foreground">{getValues('email')}</span>
            </p>
            <div className="mt-6 rounded-2xl border border-border/60 bg-muted/30 p-4 text-sm text-muted-foreground">
              Didn't receive the email? Check your spam folder or{' '}
              <button
                onClick={() => setSent(false)}
                className="text-primary font-medium hover:underline"
              >
                try a different address
              </button>
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <Link
            to={ROUTES.LOGIN}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}
