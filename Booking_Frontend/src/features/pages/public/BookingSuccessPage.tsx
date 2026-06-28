import { useLocation, useParams, Link } from 'react-router-dom'
import { Stethoscope, CalendarPlus } from 'lucide-react'
import type { BookingConfirmation } from '@/types'
import { SuccessCard } from './components/booking'

export default function BookingSuccessPage() {
  const { clinicSlug } = useParams<{ clinicSlug: string }>()
  const location = useLocation()
  const booking = location.state?.booking as BookingConfirmation | undefined

  if (!booking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-sm text-center animate-in-up space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient shadow-brand">
            <Stethoscope className="h-8 w-8 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold">No Booking Found</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              We couldn't find your booking details. Please book again.
            </p>
          </div>
          <Link
            to={`/${clinicSlug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white hover:shadow-brand transition-all"
          >
            <CalendarPlus className="h-4 w-4" />
            Book an Appointment
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-muted/40 to-background">
      {/* Top bar */}
      <div className="sticky top-0 z-10 bg-background/90 backdrop-blur-sm border-b border-border/40">
        <div className="mx-auto max-w-md px-4 py-3 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-gradient shadow-sm">
            <Stethoscope className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold">ClinicFlow</span>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-5 pb-10">
        <SuccessCard booking={booking} clinicSlug={clinicSlug!} />
      </div>
    </div>
  )
}
