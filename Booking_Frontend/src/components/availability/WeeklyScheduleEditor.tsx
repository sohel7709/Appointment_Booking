import { DayScheduleCard } from './DayScheduleCard'
import { Skeleton } from '@/components/feedback'
import type { ScheduleDay } from '@/types'

const ALL_DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']

function getDaySchedule(schedule: ScheduleDay[], dayOfWeek: string): ScheduleDay {
  return schedule.find((d) => d.dayOfWeek === dayOfWeek) || { dayOfWeek, working: false, sessions: [] }
}

interface WeeklyScheduleEditorProps {
  schedule: ScheduleDay[]
  isLoading?: boolean
  disabled?: boolean
  onToggleDay: (dayOfWeek: string, working: boolean) => void
  onAddSession: (dayOfWeek: string, startTime: string, endTime: string) => void
  onRemoveSession: (dayOfWeek: string, index: number) => void
}

export function WeeklyScheduleEditor({
  schedule,
  isLoading = false,
  disabled = false,
  onToggleDay,
  onAddSession,
  onRemoveSession,
}: WeeklyScheduleEditorProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {ALL_DAYS.map((dayOfWeek) => {
        const day = getDaySchedule(schedule, dayOfWeek)
        return (
          <DayScheduleCard
            key={dayOfWeek}
            dayOfWeek={dayOfWeek}
            day={day}
            disabled={disabled}
            onToggleWorking={(working) => onToggleDay(dayOfWeek, working)}
            onAddSession={(start, end) => onAddSession(dayOfWeek, start, end)}
            onRemoveSession={(index) => onRemoveSession(dayOfWeek, index)}
          />
        )
      })}
    </div>
  )
}