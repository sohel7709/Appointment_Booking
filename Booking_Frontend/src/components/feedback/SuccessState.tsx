import { cn } from '@/utils'
import { CheckCircle } from 'lucide-react'

interface SuccessStateProps {
  title: string
  message?: string
  className?: string
}

export function SuccessState({
  title,
  message,
  className,
}: SuccessStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 text-center',
        className
      )}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
        <CheckCircle className="h-8 w-8 text-success" />
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {message && (
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{message}</p>
      )}
    </div>
  )
}