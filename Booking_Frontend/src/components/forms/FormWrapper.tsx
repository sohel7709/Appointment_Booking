import { ReactNode } from 'react'
import { cn } from '@/utils'

interface FormWrapperProps {
  children: ReactNode
  className?: string
}

export function FormWrapper({ children, className }: FormWrapperProps) {
  return (
    <div className={cn('space-y-6', className)}>
      {children}
    </div>
  )
}

interface FormRowProps {
  children: ReactNode
  className?: string
}

export function FormRow({ children, className }: FormRowProps) {
  return (
    <div className={cn('grid gap-4 md:grid-cols-2', className)}>
      {children}
    </div>
  )
}

interface FormGroupProps {
  children: ReactNode
  className?: string
}

export function FormGroup({ children, className }: FormGroupProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {children}
    </div>
  )
}