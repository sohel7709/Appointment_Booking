import { forwardRef } from 'react'
import { cn } from '@/utils'
import { Label } from '@/components/ui'
import { Input } from '@/components/ui'
import { AlertCircle } from 'lucide-react'

export interface PhoneInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  countryCode?: string
}

const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ className, label, error, hint, countryCode = '+1', id, ...props }, ref) => {
    const inputId = id || props.name

    return (
      <div className="space-y-2">
        {label && <Label htmlFor={inputId}>{label}</Label>}
        <div className="flex">
          <span className="flex items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm text-muted-foreground">
            {countryCode}
          </span>
          <Input
            ref={ref}
            id={inputId}
            type="tel"
            className={cn(
              'flex-1 rounded-l-none',
              error && 'border-danger focus-visible:ring-danger',
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <p className="flex items-center gap-1 text-sm text-danger">
            <AlertCircle className="h-4 w-4" />
            {error}
          </p>
        )}
        {hint && !error && (
          <p className="text-sm text-muted-foreground">{hint}</p>
        )}
      </div>
    )
  }
)

PhoneInput.displayName = 'PhoneInput'

export { PhoneInput }