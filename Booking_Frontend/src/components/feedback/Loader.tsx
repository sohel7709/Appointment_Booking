import { cn } from '@/utils'
import { Stethoscope } from 'lucide-react'

interface LoaderProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'spinner' | 'dots' | 'pulse' | 'ring'
}

const sizeMap = {
  sm: { outer: 'h-8 w-8', inner: 'h-4 w-4', border: 'border-2' },
  md: { outer: 'h-12 w-12', inner: 'h-6 w-6', border: 'border-[3px]' },
  lg: { outer: 'h-16 w-16', inner: 'h-8 w-8', border: 'border-4' },
}

export function Loader({ className, size = 'md', variant = 'ring' }: LoaderProps) {
  const s = sizeMap[size]

  if (variant === 'dots') {
    return (
      <div className={cn('flex items-center gap-1.5', className)}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 rounded-full bg-primary animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    )
  }

  if (variant === 'pulse') {
    return (
      <div className={cn('relative flex items-center justify-center', s.outer, className)}>
        <span className="absolute inline-flex h-full w-full rounded-full bg-primary/20 animate-ping" />
        <span className="relative inline-flex rounded-full bg-primary/40" style={{ width: '50%', height: '50%' }} />
      </div>
    )
  }

  if (variant === 'spinner') {
    return (
      <svg
        className={cn('animate-spin text-primary', s.outer, className)}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    )
  }

  return (
    <div className={cn('relative flex items-center justify-center', s.outer, className)}>
      <div
        className={cn(
          'absolute inset-0 rounded-full border-primary/20',
          s.border,
          'border-solid'
        )}
      />
      <div
        className={cn(
          'absolute inset-0 rounded-full border-transparent border-t-primary animate-spin',
          s.border,
          'border-solid'
        )}
      />
      <div className="text-primary/70">
        <svg className={cn('animate-pulse', s.inner)} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    </div>
  )
}

interface LoadingOverlayProps {
  message?: string
}

export function LoadingOverlay({ message }: LoadingOverlayProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/90 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="h-16 w-16 rounded-2xl bg-brand-gradient p-3 shadow-brand">
            <Stethoscope className="h-10 w-10 text-white" />
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/60" />
            <span className="relative inline-flex rounded-full h-5 w-5 bg-primary" />
          </span>
        </div>
        {message && (
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">{message}</p>
            <div className="mt-2 flex justify-center gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function LoadingScreen({ message = 'Loading...' }: LoadingOverlayProps) {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-background gap-6">
      <div className="relative animate-float">
        <div className="h-20 w-20 rounded-3xl bg-brand-gradient p-4 shadow-brand">
          <Stethoscope className="h-12 w-12 text-white" />
        </div>
        <div className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-success flex items-center justify-center shadow-sm">
          <div className="h-2.5 w-2.5 rounded-full bg-white animate-pulse" />
        </div>
      </div>
      <div className="text-center space-y-2">
        <p className="text-lg font-bold tracking-tight">ClinicFlow</p>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-1.5 w-6 rounded-full bg-primary/30 overflow-hidden"
          >
            <div
              className="h-full bg-primary rounded-full animate-pulse"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="flex min-h-[400px] w-full flex-col items-center justify-center gap-4">
      <Loader size="lg" />
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  )
}
