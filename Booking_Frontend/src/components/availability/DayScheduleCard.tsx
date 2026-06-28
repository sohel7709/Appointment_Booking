import { useState } from 'react'
import { Card, CardContent, Badge, Button } from '@/components/ui'
import { SessionForm } from './SessionForm'
import { Plus } from 'lucide-react'
import { to12HourTime } from '@/utils/date'
import type { Session, ScheduleDay } from '@/types'

const DAY_LABEL_MAP: Record<string, string> = {
  MONDAY: 'Monday', TUESDAY: 'Tuesday', WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday', FRIDAY: 'Friday', SATURDAY: 'Saturday', SUNDAY: 'Sunday',
}

interface DayScheduleCardProps {
  dayOfWeek: string
  day: ScheduleDay
  onToggleWorking: (working: boolean) => void
  onAddSession: (startTime: string, endTime: string) => void
  onRemoveSession: (index: number) => void
  disabled?: boolean
}

export function DayScheduleCard({
  dayOfWeek,
  day,
  onToggleWorking,
  onAddSession,
  onRemoveSession,
  disabled = false,
}: DayScheduleCardProps) {
  const [showAddForm, setShowAddForm] = useState(false)

  return (
    <Card className={day.working ? '' : 'opacity-60'}>
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold sm:text-base">{DAY_LABEL_MAP[dayOfWeek] || dayOfWeek}</span>
            <Badge variant={day.working ? 'default' : 'secondary'} className="text-xs">
              {day.working ? 'Available' : 'Off'}
            </Badge>
          </div>
          <Button
            variant={day.working ? 'default' : 'outline'}
            size="sm"
            disabled={disabled}
            onClick={() => onToggleWorking(!day.working)}
            className="shrink-0"
          >
            {day.working ? 'On' : 'Off'}
          </Button>
        </div>

        {day.working && day.sessions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {day.sessions.map((session: Session, idx: number) => (
              <div key={idx} className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-1.5">
                <span className="text-sm font-medium">
                  {to12HourTime(session.startTime)} - {to12HourTime(session.endTime)}
                </span>
                {!disabled && (
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => onRemoveSession(idx)}>
                    <span className="text-xs">×</span>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {day.working && !disabled && (
          <>
            {!showAddForm ? (
              <Button variant="outline" size="sm" onClick={() => setShowAddForm(true)}>
                <Plus className="mr-1 h-3 w-3" />Add Session
              </Button>
            ) : (
              <div className="space-y-2">
                <SessionForm
                  onAdd={(start, end) => { onAddSession(start, end); setShowAddForm(false) }}
                />
                <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>Cancel</Button>
              </div>
            )}
          </>
        )}

        {day.working && day.sessions.length === 0 && !showAddForm && !disabled && (
          <p className="text-sm text-muted-foreground">No sessions — click "Add Session"</p>
        )}
      </CardContent>
    </Card>
  )
}