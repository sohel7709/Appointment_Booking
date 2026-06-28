import { useNavigate } from 'react-router-dom'
import { useRecentActivities } from '@/services/queries/useClinicAuditLogs'
import { Card, CardContent, CardHeader, CardTitle, Button, Skeleton } from '@/components/ui'
import { ROUTES } from '@/constants'
import { ClinicActionBadge } from '@/features/pages/clinic-admin/ClinicAuditLogsPage'
import { Activity, ArrowRight } from 'lucide-react'

function formatTimeAgo(dateStr: string): string {
  try {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60_000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  } catch {
    return ''
  }
}

export function RecentActivityWidget() {
  const navigate = useNavigate()
  const { data: activities = [], isLoading } = useRecentActivities()

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Recent Activities</CardTitle>
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1 text-xs text-muted-foreground"
            onClick={() => navigate(ROUTES.CLINIC_AUDIT_LOGS)}
          >
            View all
            <ArrowRight className="h-3 w-3" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton className="h-4 w-20 mt-0.5 shrink-0" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="py-8 text-center">
            <Activity className="mx-auto mb-2 h-8 w-8 text-muted-foreground opacity-30" />
            <p className="text-sm text-muted-foreground">No recent activities</p>
          </div>
        ) : (
          <div className="space-y-1">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted/50 cursor-pointer"
                onClick={() => navigate(ROUTES.CLINIC_AUDIT_LOGS)}
              >
                <div className="shrink-0 mt-0.5">
                  <ClinicActionBadge actionType={activity.actionType} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug truncate">
                    {activity.description || activity.actionType?.replace(/_/g, ' ')}
                  </p>
                  {activity.userName && (
                    <p className="text-xs text-muted-foreground truncate">by {activity.userName}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground whitespace-nowrap">
                  {formatTimeAgo(activity.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
