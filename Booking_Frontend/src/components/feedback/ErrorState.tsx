import { cn } from '@/utils'
import { Button } from '@/components/ui'
import { AlertTriangle, RefreshCw, WifiOff, ShieldAlert } from 'lucide-react'

interface ErrorStateProps {
  title?: string
  message?: string
  onRetry?: () => void
  className?: string
  variant?: 'default' | 'network' | 'permission'
}

const variantConfig = {
  default: { Icon: AlertTriangle, gradient: 'icon-gradient-red', bg: 'bg-danger/8 border-danger/20' },
  network: { Icon: WifiOff, gradient: 'icon-gradient-orange', bg: 'bg-warning/8 border-warning/20' },
  permission: { Icon: ShieldAlert, gradient: 'icon-gradient-pink', bg: 'bg-primary/8 border-primary/20' },
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'An error occurred while loading this content. Please try again.',
  onRetry,
  className,
  variant = 'default',
}: ErrorStateProps) {
  const { Icon, gradient, bg } = variantConfig[variant]

  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      <div className={cn('rounded-2xl border p-6 mb-4 animate-in-scale', bg)}>
        <div className={cn('h-16 w-16 rounded-2xl flex items-center justify-center mx-auto', gradient)}>
          <Icon className="h-8 w-8 text-white" />
        </div>
      </div>

      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground leading-relaxed">{message}</p>

      {onRetry && (
        <Button
          className="mt-6 gap-2"
          variant="outline"
          onClick={onRetry}
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      )}
    </div>
  )
}

export function InlineError({ message, className }: { message: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger', className)}>
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  )
}
