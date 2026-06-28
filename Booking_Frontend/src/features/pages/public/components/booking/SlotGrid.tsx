import { Clock, Sun, Moon, Sunset } from 'lucide-react'
import { cn } from '@/utils'
import type { BookingTimeSlot } from '@/types'

interface SlotGridProps {
  slots: BookingTimeSlot[] | undefined
  isLoading: boolean
  selectedSlot: BookingTimeSlot | null
  onSelectSlot: (slot: BookingTimeSlot) => void
}

function parseHour(time: string): number {
  const [h] = time.split(':').map(Number)
  return h
}

function SlotButton({
  slot,
  isSelected,
  onClick,
}: {
  slot: BookingTimeSlot
  isSelected: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      disabled={!slot.isAvailable}
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border px-2 text-center transition-all duration-200',
        'h-14 sm:h-12',
        isSelected
          ? 'border-transparent bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-brand scale-105'
          : slot.isAvailable
          ? 'border-success/30 bg-success/8 text-success hover:-translate-y-0.5 hover:border-success/60 hover:shadow-sm cursor-pointer'
          : 'cursor-not-allowed border-border/40 bg-muted/40 text-muted-foreground/40 line-through'
      )}
    >
      <span className="text-sm font-semibold tabular-nums">{slot.time}</span>
      {slot.isAvailable && !isSelected && (
        <span className="text-[10px] text-success/80 mt-0.5">Free</span>
      )}
      {isSelected && (
        <span className="text-[10px] text-white/80 mt-0.5">Selected</span>
      )}
      {!slot.isAvailable && (
        <span className="text-[10px] mt-0.5">Booked</span>
      )}
    </button>
  )
}

function SlotGroupSkeleton() {
  return (
    <div className="space-y-3">
      <div className="h-5 w-24 rounded-lg bg-muted animate-pulse" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" style={{ animationDelay: `${i * 80}ms` }} />
        ))}
      </div>
    </div>
  )
}

export function SlotGrid({ slots, isLoading, selectedSlot, onSelectSlot }: SlotGridProps) {
  if (isLoading) {
    return (
      <div className="space-y-6 animate-in-up">
        <SlotGroupSkeleton />
        <SlotGroupSkeleton />
      </div>
    )
  }

  if (!slots?.length) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card p-12 text-center animate-in-up">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
          <Clock className="h-8 w-8 text-muted-foreground" />
        </div>
        <p className="font-semibold">No Slots Available</p>
        <p className="mt-1 text-sm text-muted-foreground">
          No appointments available for this date. Try selecting a different day.
        </p>
      </div>
    )
  }

  // Group by time of day
  const morning = slots.filter((s) => parseHour(s.time) >= 6 && parseHour(s.time) < 12)
  const afternoon = slots.filter((s) => parseHour(s.time) >= 12 && parseHour(s.time) < 17)
  const evening = slots.filter((s) => parseHour(s.time) >= 17 || parseHour(s.time) < 6)

  const groups = [
    { label: 'Morning', icon: Sun, color: 'text-amber-500', slots: morning },
    { label: 'Afternoon', icon: Sunset, color: 'text-orange-500', slots: afternoon },
    { label: 'Evening', icon: Moon, color: 'text-indigo-500', slots: evening },
  ].filter((g) => g.slots.length > 0)

  const availableCount = slots.filter((s) => s.isAvailable).length

  return (
    <div className="space-y-5 animate-in-up">
      {/* Summary bar */}
      <div className="flex flex-wrap gap-2 items-center justify-between rounded-2xl border border-border/60 bg-card px-4 py-3">
        <div className="flex items-center gap-3 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-success/10 border border-success/20 px-2.5 py-1 text-xs font-semibold text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            {availableCount} available
          </span>
          <span className="text-muted-foreground text-xs">
            {slots.length - availableCount} booked
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded border border-success/40 bg-success/15" />
            Available
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded border border-transparent bg-gradient-to-br from-indigo-500 to-violet-500" />
            Selected
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded bg-muted/60 opacity-50" />
            Booked
          </span>
        </div>
      </div>

      {/* Slot groups */}
      {groups.map((group) => {
        const GroupIcon = group.icon
        return (
          <div key={group.label} className="space-y-3">
            <div className="flex items-center gap-2">
              <GroupIcon className={cn('h-4 w-4', group.color)} />
              <h4 className="text-sm font-bold text-foreground sm:text-sm">{group.label}</h4>
              <span className="text-xs text-muted-foreground">
                ({group.slots.filter((s) => s.isAvailable).length} free)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
              {group.slots.map((slot) => (
                <SlotButton
                  key={slot.id}
                  slot={slot}
                  isSelected={selectedSlot?.id === slot.id}
                  onClick={() => slot.isAvailable && onSelectSlot(slot)}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
