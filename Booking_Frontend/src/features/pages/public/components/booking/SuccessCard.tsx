import { Link } from 'react-router-dom'
import {
  CheckCircle2, Calendar, Clock, User, Stethoscope,
  Hash, CalendarPlus, Share2, Phone, MapPin,
} from 'lucide-react'
import { cn } from '@/utils'
import type { BookingConfirmation } from '@/types'

interface SuccessCardProps {
  booking: BookingConfirmation
  clinicSlug: string
}

function Row({ icon: Icon, label, value, gradient }: {
  icon: typeof User; label: string; value: string; gradient: string
}) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border/50 last:border-0">
      <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', gradient)}>
        <Icon className="h-3.5 w-3.5 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className="font-semibold text-sm truncate text-foreground">{value}</p>
      </div>
    </div>
  )
}

export function SuccessCard({ booking, clinicSlug }: SuccessCardProps) {
  const isConfirmed = booking.status === 'confirmed'
  const formattedDate = booking.date
    ? new Date(booking.date + 'T00:00:00').toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      })
    : '—'

  const refId = booking.bookingReference || booking.appointmentId?.slice(-6).toUpperCase() || booking.id?.slice(-6).toUpperCase()

  const handleShare = async () => {
    const text = `Appointment confirmed at ${booking.clinicName}!\nDoctor: ${booking.doctorName}\nDate: ${formattedDate} · ${booking.time}\nRef: ${refId}`
    if (navigator.share) {
      try { await navigator.share({ title: 'Appointment Confirmed', text }) } catch { /* ignore */ }
    } else {
      await navigator.clipboard.writeText(text)
      // silent — user sees their own copy
    }
  }

  return (
    <div className="space-y-4 animate-in-up">

      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 px-6 py-8 text-center shadow-xl">
        <div className="absolute inset-0 bg-dots opacity-10" />
        <div className="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

        <div className="relative">
          <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-white/20 animate-ping" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white/25 border-4 border-white/40 shadow-lg">
              <CheckCircle2 className="h-10 w-10 text-white" strokeWidth={2.5} />
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white">Booking Confirmed!</h1>
          <p className="mt-1 text-white/75 text-sm">Your appointment is successfully scheduled</p>

          <div className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white/20 border border-white/30 px-4 py-2.5">
            <Hash className="h-4 w-4 text-white/80" />
            <div className="text-left">
              <p className="text-[10px] text-white/60 uppercase tracking-widest">Booking Reference</p>
              <p className="text-base font-bold text-white tracking-wider font-mono">{refId}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Status */}
      <div className="flex justify-center">
        <span className={cn(
          'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold border',
          isConfirmed
            ? 'bg-success/10 text-success border-success/30'
            : 'bg-warning/10 text-warning border-warning/30'
        )}>
          <span className={cn('h-2 w-2 rounded-full animate-pulse', isConfirmed ? 'bg-success' : 'bg-warning')} />
          {isConfirmed ? 'Confirmed & Ready' : 'Pending Confirmation'}
        </span>
      </div>

      {/* Appointment details */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm print:block">
        <div className="px-4 py-2.5 bg-muted/30 border-b border-border/60">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Appointment Details</p>
        </div>
        <div className="px-4 py-1">
          {booking.clinicName && <Row icon={MapPin} label="Clinic" value={booking.clinicName} gradient="icon-gradient-primary" />}
          <Row icon={Stethoscope} label="Doctor" value={booking.doctorName} gradient="icon-gradient-green" />
          {booking.serviceName && <Row icon={Stethoscope} label="Service" value={booking.serviceName} gradient="icon-gradient-blue" />}
          <Row icon={Calendar} label="Date" value={formattedDate} gradient="icon-gradient-orange" />
          <Row icon={Clock} label="Time" value={booking.time} gradient="icon-gradient-teal" />
        </div>
      </div>

      {/* Patient */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 bg-muted/30 border-b border-border/60">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Patient</p>
        </div>
        <div className="px-4 py-1">
          <Row icon={User} label="Name" value={booking.patientName} gradient="icon-gradient-pink" />
          {booking.patientMobile && <Row icon={Phone} label="Mobile" value={booking.patientMobile} gradient="icon-gradient-teal" />}
        </div>
      </div>

      {/* Note */}
      <div className="rounded-2xl bg-primary/5 border border-primary/20 px-4 py-3 flex items-start gap-3">
        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
        <p className="text-sm text-primary/80">
          Save your reference <strong className="font-bold text-primary font-mono">{refId}</strong> and arrive 10 minutes early.
        </p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleShare}
          className="flex items-center justify-center gap-2 h-12 rounded-xl border border-border/60 bg-card text-sm font-semibold text-foreground hover:bg-accent/50 hover:border-primary/30 active:scale-[0.98] transition-all"
        >
          <Share2 className="h-4 w-4" />
          Share
        </button>
        <Link
          to={`/${clinicSlug}`}
          className="flex items-center justify-center gap-2 h-12 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white hover:shadow-brand active:scale-[0.98] transition-all"
        >
          <CalendarPlus className="h-4 w-4" />
          Book Again
        </Link>
      </div>

      <p className="text-center text-xs text-muted-foreground pb-2">
        A confirmation may be sent to your mobile number if provided.
      </p>
    </div>
  )
}
