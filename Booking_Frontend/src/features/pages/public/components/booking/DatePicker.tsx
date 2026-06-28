import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/utils'

const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** Format a local date as YYYY-MM-DD — avoids UTC timezone shift bugs */
function localDate(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

interface DatePickerProps {
  selectedDate: string
  calendarYear: number
  calendarMonth: number
  onSelectDate: (date: string) => void
  onPrevMonth: () => void
  onNextMonth: () => void
  isPrevDisabled: boolean
}

export function DatePicker({
  selectedDate,
  calendarYear,
  calendarMonth,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  isPrevDisabled,
}: DatePickerProps) {
  const now   = new Date()
  // Use LOCAL date parts — never .toISOString() which shifts to UTC
  const todayStr = localDate(now.getFullYear(), now.getMonth(), now.getDate())

  const buildGrid = () => {
    const firstDayOffset = new Date(calendarYear, calendarMonth, 1).getDay()
    const daysInMonth    = new Date(calendarYear, calendarMonth + 1, 0).getDate()
    const cells: Array<{ date: string; day: number; isPast: boolean; isToday: boolean } | null> = []

    for (let i = 0; i < firstDayOffset; i++) cells.push(null)
    for (let day = 1; day <= daysInMonth; day++) {
      const date = localDate(calendarYear, calendarMonth, day)   // ← local, no UTC shift
      cells.push({
        date,
        day,
        isPast:  date < todayStr,
        isToday: date === todayStr,
      })
    }
    return cells
  }

  const grid = buildGrid()

  const selectedFormatted = selectedDate
    ? (() => {
        const [y, m, d] = selectedDate.split('-').map(Number)
        return new Date(y, m - 1, d).toLocaleDateString('en-US', {
          weekday: 'long', month: 'long', day: 'numeric',
        })
      })()
    : null

  return (
    <div className="mx-auto w-full max-w-md animate-in-up">
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">

        {/* Month nav header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-4">
          <button
            onClick={onPrevMonth}
            disabled={isPrevDisabled}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl transition-all',
              isPrevDisabled ? 'text-white/30 cursor-not-allowed' : 'text-white hover:bg-white/20 active:scale-95'
            )}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="text-center">
            <h3 className="text-base font-bold text-white">
              {MONTHS[calendarMonth]} {calendarYear}
            </h3>
            {selectedFormatted && (
              <p className="text-[11px] text-white/75 mt-0.5">{selectedFormatted}</p>
            )}
          </div>

          <button
            onClick={onNextMonth}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white hover:bg-white/20 active:scale-95 transition-all"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Calendar grid */}
        <div className="px-3 pt-3 pb-4">
          {/* Day headers */}
          <div className="grid grid-cols-7 mb-1">
            {DAYS_OF_WEEK.map(day => (
              <div key={day} className="py-2 text-center text-[11px] font-semibold text-muted-foreground">
                {day}
              </div>
            ))}
          </div>

          {/* Date cells */}
          <div className="grid grid-cols-7 gap-0.5">
            {grid.map((cell, i) =>
              cell === null ? (
                <div key={`e-${i}`} />
              ) : (
                <button
                  key={cell.date}
                  onClick={() => !cell.isPast && onSelectDate(cell.date)}
                  disabled={cell.isPast}
                  className={cn(
                    'relative flex aspect-square w-full items-center justify-center rounded-xl',
                    'text-sm font-medium transition-all duration-150 active:scale-90',
                    selectedDate === cell.date
                      ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-brand font-bold scale-105 z-10'
                      : cell.isPast
                      ? 'text-muted-foreground/25 cursor-not-allowed'
                      : cell.isToday
                      ? 'ring-2 ring-primary text-primary font-bold bg-primary/8 hover:bg-primary/15'
                      : 'text-foreground hover:bg-primary/10 hover:text-primary'
                  )}
                >
                  {cell.day}
                  {/* Today dot when not selected */}
                  {cell.isToday && selectedDate !== cell.date && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-primary" />
                  )}
                </button>
              )
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border/60 bg-muted/30 px-4 py-2.5 text-center">
          <p className="text-[11px] text-muted-foreground">Tap a date to see available slots</p>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 shrink-0" />
          Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded-lg ring-2 ring-primary shrink-0" />
          Today
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-4 w-4 rounded-lg bg-muted shrink-0 opacity-40" />
          Past
        </span>
      </div>
    </div>
  )
}
