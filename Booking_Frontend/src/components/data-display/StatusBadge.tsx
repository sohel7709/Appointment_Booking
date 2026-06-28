import { cn } from '@/utils'
import { Badge } from '@/components/ui'

export type StatusVariant = 'active' | 'inactive' | 'suspended' | 'trial' | 'expired' | 'pending' | 'completed' | 'cancelled'

interface StatusBadgeProps {
  status: StatusVariant | string
  className?: string
}

const statusStyles: Record<string, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100',
  inactive: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100',
  suspended: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
  trial: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100',
  expired: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100',
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100',
  cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100',
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalizedStatus = status.toLowerCase()
  const styleClass = statusStyles[normalizedStatus] || statusStyles.inactive

  return (
    <Badge
      variant="outline"
      className={cn(
        'font-medium capitalize',
        styleClass,
        className
      )}
    >
      {normalizedStatus}
    </Badge>
  )
}