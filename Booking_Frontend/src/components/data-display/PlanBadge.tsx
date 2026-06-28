import { cn } from '@/utils'
import { Badge } from '@/components/ui'

interface PlanBadgeProps {
  name: string
  className?: string
}

const planStyles: Record<string, string> = {
  free: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100',
  basic: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100',
  premium: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100',
  enterprise: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100',
  trial: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100',
}

export function PlanBadge({ name, className }: PlanBadgeProps) {
  const normalizedName = name.toLowerCase()
  const styleClass = planStyles[normalizedName] || planStyles.free

  return (
    <Badge
      variant="outline"
      className={cn(
        'font-medium',
        styleClass,
        className
      )}
    >
      {name}
    </Badge>
  )
}