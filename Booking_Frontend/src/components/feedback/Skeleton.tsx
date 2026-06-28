import { cn } from '@/utils'
import { Skeleton as SkeletonUI } from '@/components/ui'

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular'
  width?: string | number
  height?: string | number
}

export function Skeleton({
  className,
  variant = 'rectangular',
  width,
  height,
  style,
  ...props
}: SkeletonProps) {
  const skeletonStyle = {
    ...style,
    width: width || style?.width,
    height: height || style?.height,
  }

  const variantClasses = {
    text: 'rounded-md',
    circular: 'rounded-full',
    rectangular: 'rounded-xl',
  }

  return (
    <SkeletonUI
      className={cn(variantClasses[variant], className)}
      style={skeletonStyle}
      {...props}
    />
  )
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4 overflow-hidden">
      <div className="flex items-center justify-between">
        <Skeleton variant="text" height={14} width="55%" />
        <Skeleton variant="circular" height={40} width={40} />
      </div>
      <Skeleton variant="text" height={32} width="40%" />
      <Skeleton variant="text" height={12} width="65%" />
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton variant="circular" height={40} width={40} />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" height={16} width="60%" />
          <Skeleton variant="text" height={12} width="40%" />
        </div>
      </div>
      <Skeleton variant="rectangular" height={120} />
      <div className="space-y-2">
        <Skeleton variant="text" height={12} width="80%" />
        <Skeleton variant="text" height={12} width="65%" />
        <Skeleton variant="text" height={12} width="70%" />
      </div>
    </div>
  )
}

export function TableRowSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <div className="flex items-center gap-4 px-4 py-3 border-b border-border/60 last:border-0">
      <Skeleton variant="circular" height={36} width={36} className="shrink-0" />
      {Array.from({ length: columns - 1 }).map((_, i) => (
        <Skeleton key={i} variant="text" height={14} className="flex-1" style={{ opacity: 1 - i * 0.15 }} />
      ))}
    </div>
  )
}

export function ListSkeleton({ items = 4 }: { items?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-border/60 p-3">
          <Skeleton variant="circular" height={36} width={36} className="shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton variant="text" height={14} width={`${70 - i * 5}%`} />
            <Skeleton variant="text" height={11} width={`${50 - i * 4}%`} />
          </div>
          <Skeleton variant="text" height={24} width={60} className="rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Skeleton variant="text" height={28} width={240} />
          <Skeleton variant="text" height={16} width={180} />
        </div>
        <Skeleton variant="rectangular" height={40} width={200} className="rounded-xl" />
      </div>
      {/* Stat cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      {/* Content */}
      <div className="grid gap-4 md:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  )
}
