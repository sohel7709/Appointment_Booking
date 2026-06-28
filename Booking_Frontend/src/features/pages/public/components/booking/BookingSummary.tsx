import { useState } from 'react'
import { User, Stethoscope, CalendarDays, Clock, IndianRupee, CheckCircle2, ChevronDown } from 'lucide-react'
import type { BookingDoctor, BookingService, BookingTimeSlot } from '@/types'
import { cn } from '@/utils'

interface BookingSummaryProps {
  doctor: BookingDoctor | null
  service: BookingService | null
  date: string
  slot: BookingTimeSlot | null
}

function SummaryRow({ icon: Icon, label, value, gradient }: {
  icon: typeof User; label: string; value: string; gradient?: string
}) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border/50 last:border-0">
      <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', gradient || 'bg-primary/10')}>
        <Icon className={cn('h-3.5 w-3.5', gradient ? 'text-white' : 'text-primary')} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className="text-sm font-semibold truncate text-foreground">{value}</p>
      </div>
    </div>
  )
}

function FullCard({ doctor, service, slot, formattedDate }: {
  doctor: BookingDoctor | null
  service: BookingService | null
  slot: BookingTimeSlot | null
  formattedDate: string
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-white" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wide">Booking Summary</h3>
        </div>
      </div>
      <div className="px-4 py-1">
        <SummaryRow icon={User} label="Doctor" value={doctor?.name ?? '—'} gradient="icon-gradient-green" />
        <SummaryRow icon={Stethoscope} label="Service" value={service?.name ?? 'General'} gradient="icon-gradient-blue" />
        <SummaryRow icon={CalendarDays} label="Date" value={formattedDate} gradient="icon-gradient-orange" />
        <SummaryRow icon={Clock} label="Time" value={slot?.time ?? '—'} gradient="icon-gradient-teal" />
      </div>
      {service && (
        <div className="mx-4 mb-4 rounded-xl bg-primary/5 border border-primary/20 px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Total</span>
            {service.duration && <span className="text-xs text-muted-foreground">· {service.duration} min</span>}
          </div>
          <span className="text-xl font-bold text-primary">₹{service.price}</span>
        </div>
      )}
      <div className="border-t border-border/60 bg-muted/30 px-4 py-2.5">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 className="h-3 w-3 text-success shrink-0" />
          Ready to confirm
        </div>
      </div>
    </div>
  )
}

export function BookingSummary({ doctor, service, date, slot }: BookingSummaryProps) {
  const [open, setOpen] = useState(false)

  const formattedDate = date
    ? new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric',
      })
    : '—'

  const selections = [
    doctor && { icon: User, value: doctor.name },
    service && { icon: Stethoscope, value: service.name },
    date && { icon: CalendarDays, value: formattedDate },
    slot && { icon: Clock, value: slot.time },
  ].filter(Boolean) as { icon: typeof User; value: string }[]

  return (
    <>
      {/* Mobile: collapsible */}
      <div className="lg:hidden">
        <button
          onClick={() => setOpen(o => !o)}
          className="w-full flex items-center justify-between rounded-2xl border border-border/60 bg-card px-4 min-h-[52px] text-sm font-semibold text-foreground active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
            <span>{open ? 'Hide summary' : 'View booking summary'}</span>
          </div>
          <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform duration-200', open && 'rotate-180')} />
        </button>

        {/* Compact chips when collapsed */}
        {!open && selections.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            {selections.map(({ icon: Icon, value }, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground">
                <Icon className="h-3 w-3 text-primary shrink-0" />
                <span className="truncate max-w-[100px]">{value}</span>
              </span>
            ))}
          </div>
        )}

        {open && (
          <div className="mt-2 animate-fade-in">
            <FullCard doctor={doctor} service={service} slot={slot} formattedDate={formattedDate} />
          </div>
        )}
      </div>

      {/* Desktop: always shown */}
      <div className="hidden lg:block">
        <FullCard doctor={doctor} service={service} slot={slot} formattedDate={formattedDate} />
      </div>
    </>
  )
}
