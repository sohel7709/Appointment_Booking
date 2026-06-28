import { cn } from '@/utils'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type IconGradient =
  | 'primary'
  | 'blue'
  | 'green'
  | 'orange'
  | 'pink'
  | 'teal'
  | 'red'
  | 'yellow'

const gradientMap: Record<IconGradient, string> = {
  primary: 'icon-gradient-primary',
  blue: 'icon-gradient-blue',
  green: 'icon-gradient-green',
  orange: 'icon-gradient-orange',
  pink: 'icon-gradient-pink',
  teal: 'icon-gradient-teal',
  red: 'icon-gradient-red',
  yellow: 'icon-gradient-yellow',
}


interface StatCardProps {
  title: string
  value: string | number
  description?: string
  icon?: LucideIcon
  trend?: {
    value: number
    isPositive: boolean
    label?: string
  }
  className?: string
  gradient?: IconGradient
  delay?: number
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  className,
  gradient = 'primary',
  delay = 0,
}: StatCardProps) {
  const gradientClass = gradientMap[gradient]

  return (
    <div
      className={cn('animate-in-up', className)}
      style={{ animationDelay: `${delay}ms` }}
    >
      <Card className="group relative overflow-hidden border-border/60 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
        {/* Subtle gradient overlay on hover */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-gradient-to-br from-primary/[0.02] to-transparent" />

        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-muted-foreground truncate">{title}</p>
              <div className="mt-2 animate-count-up" style={{ animationDelay: `${delay + 100}ms` }}>
                <span className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {value}
                </span>
              </div>
              {(description || trend) && (
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  {trend && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold',
                        trend.isPositive
                          ? 'bg-success/10 text-success'
                          : 'bg-danger/10 text-danger'
                      )}
                    >
                      {trend.isPositive ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {trend.isPositive ? '+' : ''}{trend.value}%
                    </span>
                  )}
                  {description && (
                    <span className="text-xs text-muted-foreground">{description}</span>
                  )}
                  {trend?.label && !description && (
                    <span className="text-xs text-muted-foreground">{trend.label}</span>
                  )}
                </div>
              )}
            </div>

            {Icon && (
              <div
                className={cn(
                  'ml-4 shrink-0 h-10 w-10 sm:h-12 sm:w-12 rounded-2xl flex items-center justify-center shadow-sm',
                  'transition-transform duration-300 group-hover:scale-110',
                  gradientClass
                )}
              >
                <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
              </div>
            )}
          </div>
        </CardContent>

        {/* Bottom accent line */}
        <div className={cn('h-0.5 w-full', gradientClass)} />
      </Card>
    </div>
  )
}

interface InfoCardProps {
  title: string
  description?: string
  children?: React.ReactNode
  className?: string
  action?: React.ReactNode
  badge?: React.ReactNode
}

export function InfoCard({
  title,
  description,
  children,
  className,
  action,
  badge,
}: InfoCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
            {description && (
              <CardDescription className="mt-0.5">{description}</CardDescription>
            )}
          </div>
          {badge && <div className="shrink-0">{badge}</div>}
        </div>
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
      {action && (
        <CardFooter className="border-t border-border/60 pt-3 mt-1">
          {action}
        </CardFooter>
      )}
    </Card>
  )
}

interface MiniStatProps {
  label: string
  value: string | number
  change?: number
  className?: string
}

export function MiniStat({ label, value, change, className }: MiniStatProps) {
  return (
    <div className={cn('flex items-center justify-between py-2', className)}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold">{value}</span>
        {change !== undefined && (
          <span
            className={cn(
              'text-xs font-medium',
              change > 0 ? 'text-success' : change < 0 ? 'text-danger' : 'text-muted-foreground'
            )}
          >
            {change > 0 ? <TrendingUp className="h-3 w-3 inline" /> : change < 0 ? <TrendingDown className="h-3 w-3 inline" /> : <Minus className="h-3 w-3 inline" />}
            {' '}{Math.abs(change)}%
          </span>
        )}
      </div>
    </div>
  )
}
