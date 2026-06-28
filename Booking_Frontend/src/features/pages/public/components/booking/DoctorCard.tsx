import { Star, Briefcase, CheckCircle2 } from 'lucide-react'
import { cn } from '@/utils'
import type { BookingDoctor } from '@/types'

interface DoctorCardProps {
  doctor: BookingDoctor
  isSelected: boolean
  onSelect: (doctor: BookingDoctor) => void
  index?: number
}

export function DoctorCard({ doctor, isSelected, onSelect, index = 0 }: DoctorCardProps) {
  const initial = doctor.name ? doctor.name.replace('Dr. ', '').charAt(0).toUpperCase() : 'D'
  const spec    = doctor.specialization || doctor.specialist

  return (
    <button
      onClick={() => onSelect(doctor)}
      className={cn(
        'group relative w-full rounded-2xl border bg-card text-left transition-all duration-200',
        'active:scale-[0.98] animate-in-up',
        isSelected
          ? 'border-primary ring-2 ring-primary/25 bg-primary/[0.03] shadow-brand'
          : 'border-border/60 hover:border-primary/50 hover:shadow-md'
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Selected checkmark badge */}
      {isSelected && (
        <div className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary shadow-sm z-10">
          <CheckCircle2 className="h-3.5 w-3.5 text-white" />
        </div>
      )}

      <div className="flex items-center gap-3 p-4">
        {/* Avatar */}
        {doctor.image ? (
          <img src={doctor.image} alt={doctor.name}
            className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm">
            <span className="text-lg font-bold text-white">{initial}</span>
          </div>
        )}

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={cn(
              'font-bold truncate transition-colors',
              isSelected ? 'text-primary' : 'text-foreground group-hover:text-primary'
            )}>
              {doctor.name}
            </p>
            <div className="flex items-center gap-0.5 shrink-0">
              <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">4.9</span>
            </div>
          </div>

          {spec && (
            <p className="text-xs text-muted-foreground truncate mt-0.5">{spec}</p>
          )}

          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {doctor.experience != null && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                <Briefcase className="h-2.5 w-2.5" />
                {doctor.experience} yrs
              </span>
            )}
            <span className={cn(
              'inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[10px] font-medium border',
              isSelected
                ? 'bg-primary/10 text-primary border-primary/20'
                : 'bg-success/10 text-success border-success/20'
            )}>
              <span className={cn('h-1.5 w-1.5 rounded-full', isSelected ? 'bg-primary' : 'bg-success')} />
              {isSelected ? 'Selected' : 'Available'}
            </span>
          </div>
        </div>
      </div>

      {/* Tap indicator bar at bottom */}
      <div className={cn(
        'mx-4 mb-3 flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-all',
        isSelected
          ? 'bg-primary text-white'
          : 'bg-muted/50 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'
      )}>
        {isSelected ? '✓ Tap to change' : 'Tap to select'}
      </div>
    </button>
  )
}
