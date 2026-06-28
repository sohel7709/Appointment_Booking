import { forwardRef } from 'react'
import { cn } from '@/utils'
import { Textarea as UITextarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui'
import { AlertCircle } from 'lucide-react'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const textareaId = id || props.name

    return (
      <div className="space-y-2">
        {label && <Label htmlFor={textareaId}>{label}</Label>}
        <UITextarea
          ref={ref}
          id={textareaId}
          className={cn(error && 'border-danger focus-visible:ring-danger', className)}
          {...props}
        />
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

Textarea.displayName = 'Textarea'

export { Textarea }