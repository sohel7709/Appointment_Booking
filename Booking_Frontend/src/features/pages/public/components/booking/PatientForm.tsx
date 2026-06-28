import type { ChangeEvent } from 'react'
import { User, Phone, FileText, ArrowRight, Shield, Zap } from 'lucide-react'
import { cn } from '@/utils'

export interface PatientFormData {
  patientName: string
  mobile: string
  notes: string
}

interface PatientFormProps {
  data: PatientFormData
  errors: Record<string, string>
  isSubmitting: boolean
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  onSubmit: () => void
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground flex items-center gap-1">
        {label}
        {required && <span className="text-danger text-xs">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-danger flex items-center gap-1 animate-fade-in">
          <span className="h-3.5 w-3.5 rounded-full border border-danger/50 inline-flex items-center justify-center text-[9px] font-bold shrink-0">!</span>
          {error}
        </p>
      )}
    </div>
  )
}

export function PatientForm({ data, errors, isSubmitting, onChange, onSubmit }: PatientFormProps) {
  return (
    <div className="space-y-5">
      <Field label="Full Name" required error={errors.patientName}>
        <div className="relative">
          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            name="patientName"
            autoComplete="name"
            value={data.patientName}
            onChange={onChange}
            placeholder="Enter your full name"
            className={cn(
              'w-full h-12 rounded-xl border pl-10 pr-4 text-sm transition-all duration-200',
              'bg-background placeholder:text-muted-foreground/60',
              'focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60',
              errors.patientName
                ? 'border-danger/60 bg-danger/5 focus:ring-danger/20 focus:border-danger/60'
                : 'border-border/70 hover:border-border'
            )}
          />
        </div>
      </Field>

      <Field label="Mobile Number" required error={errors.mobile}>
        <div className="relative">
          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            name="mobile"
            type="tel"
            autoComplete="tel"
            value={data.mobile}
            onChange={onChange}
            placeholder="+1 234 567 8900"
            className={cn(
              'w-full h-12 rounded-xl border pl-10 pr-4 text-sm transition-all duration-200',
              'bg-background placeholder:text-muted-foreground/60',
              'focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60',
              errors.mobile
                ? 'border-danger/60 bg-danger/5 focus:ring-danger/20 focus:border-danger/60'
                : 'border-border/70 hover:border-border'
            )}
          />
        </div>
      </Field>

      <Field label="Symptoms / Notes" error={errors.notes}>
        <div className="relative">
          <FileText className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
          <textarea
            name="notes"
            autoComplete="off"
            value={data.notes}
            onChange={onChange}
            placeholder="Describe your symptoms or any special requirements…"
            rows={3}
            className={cn(
              'w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm transition-all duration-200 resize-none',
              'bg-background placeholder:text-muted-foreground/60',
              'focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60',
              'border-border/70 hover:border-border'
            )}
          />
        </div>
      </Field>

      {/* Submit — h-14 on mobile, h-12 on sm+ */}
      <button
        onClick={onSubmit}
        disabled={isSubmitting}
        className={cn(
          'w-full h-14 sm:h-12 rounded-xl text-base font-semibold transition-all duration-200 flex items-center justify-center gap-2',
          'bg-gradient-to-r from-indigo-600 to-violet-600 text-white',
          'hover:shadow-brand hover:-translate-y-0.5',
          'disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none'
        )}
      >
        {isSubmitting ? (
          <>
            <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            Confirming Booking…
          </>
        ) : (
          <>
            Confirm Appointment
            <ArrowRight className="h-5 w-5" />
          </>
        )}
      </button>

      {/* Trust signals — stack vertically on mobile, side by side on sm+ */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
          <Zap className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          Instant confirmation
        </div>
        <div className="flex flex-1 items-center gap-2 rounded-xl bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
          <Shield className="h-3.5 w-3.5 text-success shrink-0" />
          No account needed
        </div>
      </div>
    </div>
  )
}
