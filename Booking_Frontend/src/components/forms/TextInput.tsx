import { forwardRef } from 'react'
import { cn } from '@/utils'
import { Label } from '@/components/ui'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  success?: boolean
}

const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  ({ className, label, error, hint, success, id, ...props }, ref) => {
    const inputId = id || props.name

    return (
      <div className="space-y-1.5">
        {label && (
          <Label
            htmlFor={inputId}
            className={cn(
              'text-sm font-medium',
              error ? 'text-danger' : 'text-foreground'
            )}
          >
            {label}
          </Label>
        )}

        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'flex h-10 w-full rounded-xl border bg-background px-3.5 py-2 text-sm',
              'ring-offset-background transition-all duration-200',
              'placeholder:text-muted-foreground/60',
              'focus:outline-none focus:ring-2 focus:ring-offset-0',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error
                ? 'border-danger/60 focus:border-danger focus:ring-danger/20 bg-danger/5'
                : success
                ? 'border-success/60 focus:border-success focus:ring-success/20 bg-success/5'
                : 'border-border/70 focus:border-primary/60 focus:ring-primary/15 hover:border-border',
              className
            )}
            {...props}
          />
          {(error || success) && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              {error ? (
                <AlertCircle className="h-4 w-4 text-danger" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-success" />
              )}
            </div>
          )}
        </div>

        {error && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-danger animate-fade-in">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        )}

        {hint && !error && (
          <p className="text-xs text-muted-foreground">{hint}</p>
        )}
      </div>
    )
  }
)

TextInput.displayName = 'TextInput'

export { TextInput }
