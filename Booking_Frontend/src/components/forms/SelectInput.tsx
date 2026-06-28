import { forwardRef } from 'react'
import { cn } from '@/utils'
import { Label } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { AlertCircle } from 'lucide-react'

export interface SelectInputProps {
  label?: string
  error?: string
  hint?: string
  options: { value: string; label: string }[]
  placeholder?: string
  className?: string
  id?: string
  name?: string
  value?: string
  onValueChange?: (value: string) => void
}

const EMPTY_SELECT_VALUE = '__empty__'

const SelectInput = forwardRef<React.ElementRef<typeof Select>, SelectInputProps>(
  ({ className, label, error, hint, options, placeholder, id, value, onValueChange, ...props }, ref) => {
    const inputId = id || props.name
    const selectValue = value === '' ? EMPTY_SELECT_VALUE : value

    const handleValueChange = (nextValue: string) => {
      onValueChange?.(nextValue === EMPTY_SELECT_VALUE ? '' : nextValue)
    }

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

        <Select {...props} value={selectValue} onValueChange={handleValueChange}>
          <SelectTrigger
            ref={ref}
            id={inputId}
            className={cn(
              'h-10 rounded-xl border transition-all duration-200',
              error
                ? 'border-danger/60 focus:border-danger focus:ring-danger/20 bg-danger/5'
                : 'border-border/70 hover:border-border focus:border-primary/60 focus:ring-primary/15',
              className
            )}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="rounded-xl border-border/60 shadow-lg">
            {options.map((option) => (
              <SelectItem
                key={option.value || EMPTY_SELECT_VALUE}
                value={option.value === '' ? EMPTY_SELECT_VALUE : option.value}
                className="rounded-lg cursor-pointer"
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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

SelectInput.displayName = 'SelectInput'

export { SelectInput }
