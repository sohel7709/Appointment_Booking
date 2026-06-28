import { User } from 'lucide-react'
import { DoctorCard } from './DoctorCard'
import type { BookingDoctor } from '@/types'

interface DoctorSelectorProps {
  doctors: BookingDoctor[] | undefined
  isLoading: boolean
  selectedDoctor: BookingDoctor | null
  onSelect: (doctor: BookingDoctor) => void
}

function DoctorCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 shrink-0 rounded-2xl bg-muted" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded-lg bg-muted" />
          <div className="h-3 w-1/2 rounded-lg bg-muted" />
          <div className="h-3 w-1/3 rounded-lg bg-muted" />
        </div>
      </div>
      <div className="mt-3 mx-0 h-8 rounded-xl bg-muted" />
    </div>
  )
}

export function DoctorSelector({ doctors, isLoading, selectedDoctor, onSelect }: DoctorSelectorProps) {
  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {[1, 2, 3, 4].map(i => <DoctorCardSkeleton key={i} />)}
      </div>
    )
  }

  if (!doctors?.length) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card p-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
          <User className="h-7 w-7 text-muted-foreground" />
        </div>
        <p className="font-semibold text-foreground">No Doctors Available</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This clinic has no listed doctors yet. Please check back later.
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {doctors.map((doctor, i) => (
        <DoctorCard
          key={doctor.id}
          doctor={doctor}
          isSelected={selectedDoctor?.id === doctor.id}
          onSelect={onSelect}
          index={i}
        />
      ))}
    </div>
  )
}
