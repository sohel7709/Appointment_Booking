import { cn } from '@/utils'
import { Button } from '@/components/ui'
import { FileQuestion, Inbox, SearchX, CalendarX, UserX, FolderOpen } from 'lucide-react'

interface EmptyStateProps {
  icon?: 'inbox' | 'question' | 'search' | 'calendar' | 'user' | 'folder'
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  secondaryAction?: {
    label: string
    onClick: () => void
  }
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

const icons = {
  inbox: Inbox,
  question: FileQuestion,
  search: SearchX,
  calendar: CalendarX,
  user: UserX,
  folder: FolderOpen,
}

const iconColors = {
  inbox: 'icon-gradient-primary',
  question: 'icon-gradient-blue',
  search: 'icon-gradient-teal',
  calendar: 'icon-gradient-orange',
  user: 'icon-gradient-pink',
  folder: 'icon-gradient-primary',
}

export function EmptyState({
  icon = 'inbox',
  title,
  description,
  action,
  secondaryAction,
  className,
  size = 'md',
}: EmptyStateProps) {
  const Icon = icons[icon]
  const colorClass = iconColors[icon]

  const sizes = {
    sm: { wrapper: 'py-8', iconBox: 'h-12 w-12', iconSize: 'h-6 w-6', title: 'text-base', desc: 'text-sm' },
    md: { wrapper: 'py-12', iconBox: 'h-16 w-16', iconSize: 'h-8 w-8', title: 'text-lg', desc: 'text-sm' },
    lg: { wrapper: 'py-16', iconBox: 'h-20 w-20', iconSize: 'h-10 w-10', title: 'text-xl', desc: 'text-base' },
  }
  const s = sizes[size]

  return (
    <div className={cn('flex flex-col items-center justify-center text-center', s.wrapper, className)}>
      <div className="relative mb-4 animate-in-scale">
        <div
          className={cn(
            'flex items-center justify-center rounded-2xl',
            colorClass,
            s.iconBox
          )}
        >
          <Icon className={cn('text-white', s.iconSize)} />
        </div>
        <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-muted flex items-center justify-center">
          <div className="h-2 w-2 rounded-full bg-muted-foreground/40" />
        </div>
      </div>

      <h3 className={cn('font-semibold text-foreground mt-2', s.title)}>{title}</h3>

      {description && (
        <p className={cn('mt-2 max-w-sm text-muted-foreground leading-relaxed', s.desc)}>
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
          {action && (
            <Button onClick={action.onClick} className="min-w-[140px]">
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button variant="outline" onClick={secondaryAction.onClick} className="min-w-[140px]">
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
