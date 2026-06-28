import { useState } from 'react'
import { Button, Input } from '@/components/ui'
import { Plus, Trash2 } from 'lucide-react'
import { to12HourTime } from '@/utils/date'

interface SessionFormProps {
  existingStartTime?: string
  existingEndTime?: string
  onAdd: (startTime: string, endTime: string) => void
  onRemove?: () => void
  mode?: 'add' | 'edit'
}

export function SessionForm({ existingStartTime, existingEndTime, onAdd, onRemove, mode = 'add' }: SessionFormProps) {
  const [startTime, setStartTime] = useState(existingStartTime || '')
  const [endTime, setEndTime] = useState(existingEndTime || '')

  const handleAdd = () => {
    if (!startTime || !endTime) return
    if (startTime >= endTime) return
    onAdd(startTime, endTime)
    if (mode === 'add') {
      setStartTime('')
      setEndTime('')
    }
  }

  if (mode === 'edit' && existingStartTime && existingEndTime) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-1.5">
        <span className="text-sm font-medium">
          {to12HourTime(existingStartTime)} - {to12HourTime(existingEndTime)}
        </span>
        {onRemove && (
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onRemove}>
            <Trash2 className="h-3 w-3" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="time"
        value={startTime}
        onChange={(e) => setStartTime(e.target.value)}
        className="w-28 min-w-0 sm:w-32"
      />
      <span className="text-xs text-muted-foreground">to</span>
      <Input
        type="time"
        value={endTime}
        onChange={(e) => setEndTime(e.target.value)}
        className="w-28 min-w-0 sm:w-32"
      />
      <Button size="sm" onClick={handleAdd} disabled={!startTime || !endTime || startTime >= endTime}>
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  )
}