import { useState } from 'react'
import { MapPin, Phone, Clock, Stethoscope, ChevronDown, ChevronUp, Star, Zap, Globe } from 'lucide-react'
import type { BookingClinic } from '@/types'
import { cn } from '@/utils'

const DAY_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
const DAY_SHORT: Record<string, string> = {
  MONDAY: 'Mon', TUESDAY: 'Tue', WEDNESDAY: 'Wed', THURSDAY: 'Thu',
  FRIDAY: 'Fri', SATURDAY: 'Sat', SUNDAY: 'Sun',
}
const TODAY_NAME = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][new Date().getDay()]

interface ClinicHeaderProps {
  clinic: BookingClinic
}

export function ClinicHeader({ clinic }: ClinicHeaderProps) {
  const [hoursOpen, setHoursOpen] = useState(false)

  const days = (clinic.workingHours as any)?.days as Array<{
    dayOfWeek: string; startTime?: string; endTime?: string
  }> | undefined

  const todayDay = days?.find(d => d.dayOfWeek === TODAY_NAME)
  const hasDays  = !!days?.length

  return (
    <div className="relative bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700">
      {/* Decorations — clipped by this element only, not affecting children */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-6  -left-6  h-24 w-24 rounded-full bg-white/5 blur-2xl" />
      </div>

      <div className="relative mx-auto max-w-5xl px-4 pt-4 pb-3 sm:pt-7 sm:pb-5">

        {/* ── Mobile header ── */}
        <div className="flex items-center gap-3 sm:hidden">
          {/* Avatar */}
          <div className="shrink-0">
            {clinic.logo
              ? <img src={clinic.logo} alt={clinic.name} className="h-12 w-12 rounded-2xl object-cover border-2 border-white/30" />
              : <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 border border-white/20">
                  <Stethoscope className="h-6 w-6 text-white" />
                </div>
            }
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
              <h1 className="text-base font-bold text-white leading-tight">{clinic.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/25 border border-success/40 px-2 py-0.5 text-[10px] font-semibold text-white shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                Open
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-white/75">
              {clinic.address && (
                <span className="flex items-center gap-1 min-w-0">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{clinic.address}</span>
                </span>
              )}
              {clinic.phone && (
                <a href={`tel:${clinic.phone}`} className="flex items-center gap-1 shrink-0 text-white/90 font-medium">
                  <Phone className="h-3 w-3" />
                  {clinic.phone}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* ── Desktop header ── */}
        <div className="hidden sm:flex items-start gap-5">
          <div className="shrink-0">
            {clinic.logo
              ? <img src={clinic.logo} alt={clinic.name} className="h-18 w-18 rounded-2xl object-cover border-2 border-white/30 shadow-lg" />
              : <div className="flex h-18 w-18 items-center justify-center rounded-2xl bg-white/15 border border-white/20 shadow-lg">
                  <Stethoscope className="h-9 w-9 text-white" />
                </div>
            }
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-white">{clinic.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/20 border border-success/30 px-2.5 py-0.5 text-xs font-semibold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                Accepting Bookings
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/80">
              {clinic.address && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />{clinic.address}
                </span>
              )}
              {clinic.phone && (
                <a href={`tel:${clinic.phone}`} className="flex items-center gap-1.5 hover:text-white">
                  <Phone className="h-3.5 w-3.5 shrink-0" />{clinic.phone}
                </a>
              )}
              {todayDay?.startTime && (
                <span className="flex items-center gap-1.5 text-green-300">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  Today: {todayDay.startTime}–{todayDay.endTime}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── Stats chips — flex-wrap so they never clip ── */}
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white whitespace-nowrap">
            <Star className="h-3.5 w-3.5 text-amber-300 fill-amber-300 shrink-0" />
            4.8 Rating
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white whitespace-nowrap">
            <Globe className="h-3.5 w-3.5 shrink-0" />
            Online Booking
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white whitespace-nowrap">
            <Zap className="h-3.5 w-3.5 shrink-0" />
            Instant Confirm
          </span>
          {todayDay?.startTime && (
            <span className="inline-flex sm:hidden items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-medium text-green-300 whitespace-nowrap">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {todayDay.startTime}–{todayDay.endTime}
            </span>
          )}
        </div>

        {/* ── Working hours accordion ── */}
        {hasDays && (
          <div className="mt-2.5">
            <button
              onClick={() => setHoursOpen(o => !o)}
              className="flex min-h-[40px] items-center gap-2 text-xs font-medium text-white/65 hover:text-white transition-colors"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {hoursOpen ? 'Hide hours' : 'View working hours'}
              {hoursOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {hoursOpen && (
              <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 animate-fade-in sm:grid-cols-4 lg:grid-cols-7">
                {DAY_ORDER.map(name => {
                  const d = days?.find(x => x.dayOfWeek === name)
                  return (
                    <div key={name} className="flex items-center justify-between text-[11px]">
                      <span className="text-white/55">{DAY_SHORT[name]}</span>
                      <span className={cn('ml-2 font-medium', d?.startTime ? 'text-green-300' : 'text-red-300/70')}>
                        {d?.startTime && d?.endTime ? `${d.startTime}–${d.endTime}` : 'Closed'}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
