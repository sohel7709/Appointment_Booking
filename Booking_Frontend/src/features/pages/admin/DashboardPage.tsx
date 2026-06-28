import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import {
  useDashboardStats,
  useRecentActivity,
  useUpcomingAppointments,
  useTodaysAppointments,
} from '@/services/queries'
import { StatCard } from '@/components/data-display'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui'
import { Skeleton } from '@/components/feedback'
import { Badge } from '@/components/ui'
import {
  Calendar,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Activity,
  TrendingUp,
} from 'lucide-react'

function formatTime(timestamp: string) {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

function getActivityIcon(type: string) {
  switch (type) {
    case 'appointment_created':
      return <Calendar className="h-4 w-4" />
    case 'appointment_completed':
      return <CheckCircle className="h-4 w-4 text-success" />
    case 'appointment_cancelled':
      return <XCircle className="h-4 w-4 text-destructive" />
    case 'patient_registered':
      return <Users className="h-4 w-4" />
    case 'booking_created':
      return <Clock className="h-4 w-4" />
    default:
      return <Activity className="h-4 w-4" />
  }
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { data: stats, isLoading: loadingStats } = useDashboardStats()
  const { data: activities, isLoading: loadingActivities } = useRecentActivity()
  const { data: upcomingAppointments, isLoading: loadingUpcoming } = useUpcomingAppointments()
  const { data: todaysData, isLoading: loadingToday } = useTodaysAppointments()

  const todaysAppointments = todaysData?.data || []
  const todaysCount = todaysData?.count || 0

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <p className="text-muted-foreground">Here's your clinic overview.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loadingStats ? (
          <>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </>
        ) : (
          <>
            <StatCard
              title="Today's Appointments"
              value={stats?.todayAppointments ?? todaysCount}
              icon={Calendar}
            />
            <StatCard
              title="Pending"
              value={stats?.pendingAppointments ?? 0}
              description="Appointments"
              icon={Clock}
            />
            <StatCard
              title="Completed"
              value={stats?.completedAppointments ?? 0}
              description="Today"
              icon={CheckCircle}
            />
            <StatCard
              title="Total Patients"
              value={stats?.totalPatients ?? 0}
              icon={Users}
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's Appointments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Today's Appointments</CardTitle>
            <Badge variant="secondary">{todaysCount} today</Badge>
          </CardHeader>
          <CardContent>
            {loadingToday ? (
              <div className="space-y-3">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : !todaysAppointments || todaysAppointments.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">
                No appointments scheduled for today
              </p>
            ) : (
              <div className="space-y-3">
                {todaysAppointments.slice(0, 5).map((apt) => (
                  <div
                    key={apt.id}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{apt.patientId.slice(0, 8)}</p>
                        <p className="text-sm text-muted-foreground">
                          {apt.startTime} - {apt.endTime}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        apt.status === 'confirmed'
                          ? 'default'
                          : apt.status === 'pending'
                          ? 'outline'
                          : 'secondary'
                      }
                    >
                      {apt.status}
                    </Badge>
                  </div>
                ))}
                {todaysAppointments.length > 5 && (
                  <button
                    onClick={() => navigate(ROUTES.APPOINTMENTS)}
                    className="w-full py-2 text-center text-sm text-primary hover:underline"
                  >
                    View all {todaysAppointments.length} appointments
                  </button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingActivities ? (
              <div className="space-y-3">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : activities?.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">
                No recent activity
              </p>
            ) : (
              <div className="space-y-4">
                {activities?.slice(0, 6).map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3"
                  >
                    <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm">{activity.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatTime(activity.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Appointments */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Upcoming Appointments</CardTitle>
          <Badge variant="secondary">{upcomingAppointments?.length ?? 0} scheduled</Badge>
        </CardHeader>
        <CardContent>
          {loadingUpcoming ? (
            <div className="space-y-3">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : upcomingAppointments?.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              No upcoming appointments
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingAppointments?.slice(0, 6).map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-lg border p-4"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <Badge variant="outline">{apt.type}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(apt.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="font-medium">{apt.patientName}</p>
                  <p className="text-sm text-muted-foreground">
                    {apt.startTime} - {apt.endTime}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Dr. {apt.doctorName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts Ready Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-48 items-center justify-center rounded-lg border border-dashed">
            <div className="text-center">
              <TrendingUp className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                Chart integration ready
              </p>
              <p className="text-xs text-muted-foreground">
                Connect a charting library to visualize appointment trends
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}