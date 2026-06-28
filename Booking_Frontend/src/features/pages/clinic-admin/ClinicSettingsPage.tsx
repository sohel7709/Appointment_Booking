import { useClinicSettings, useClinicNotifications, useUpdateClinicSettings, useMarkNotificationRead } from '@/services/queries/useSettings'
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/ui'
import { Skeleton } from '@/components/feedback'
import { toast } from 'sonner'

type NotificationLike = {
  id: string
  title?: string
  message?: string
  isRead?: boolean
  createdAt?: string
  [key: string]: unknown
}

export default function ClinicSettingsPage() {
  const { data: settingsData, isLoading: loadingSettings } = useClinicSettings()
  const { data: notificationsData, isLoading: loadingNotifications } = useClinicNotifications()

  const updateSettings = useUpdateClinicSettings()
  const markRead = useMarkNotificationRead()

  const settings = settingsData as any
  const notifications = (notificationsData as NotificationLike[] | undefined) || []

  const handleSave = async () => {
    try {
      // Best-effort: pass settings object as-is.
      await updateSettings.mutateAsync({ data: settings })
      toast.success('Settings updated')
    } catch {
      toast.error('Failed to update settings')
    }
  }

  const handleMarkRead = async (id: string) => {
    try {
      await markRead.mutateAsync({ id })
    } catch {
      toast.error('Failed to mark notification as read')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Clinic Settings</h2>
        <p className="text-muted-foreground">Manage clinic configuration and notifications.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingSettings ? (
              <div className="space-y-3">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Generic form fields (until backend DTOs are typed in frontend) */}
                <div>
                  <label className="mb-1 block text-sm font-medium">Clinic Name</label>
                  <Input
                    value={settings?.name ?? ''}
                    onChange={(e) => {
                      settings.name = e.target.value
                    }}
                    disabled
                    placeholder="(Read-only until DTOs are typed)"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <Button onClick={handleSave} disabled={updateSettings.isPending || !settings}>
                    {updateSettings.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingNotifications ? (
              <div className="space-y-3">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : notifications.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">No notifications</p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div key={n.id} className="rounded-lg border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{(n.title as string) || 'Notification'}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {(n.message as string) || ''}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <Button
                          size="sm"
                          variant={n.isRead ? 'secondary' : 'default'}
                          onClick={() => handleMarkRead(n.id)}
                          disabled={!!n.isRead}
                        >
                          {n.isRead ? 'Read' : 'Mark read'}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
