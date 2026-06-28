import { useParams, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { usePatient } from '@/services/queries/usePatients'
import { useAppointments } from '@/services/queries/useAppointments'
import { Badge, Button } from '@/components/ui'
import { Skeleton } from '@/components/feedback'
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Calendar,
  FileText,
  Clock,
  Stethoscope,
  Pencil,
  Loader2,
} from 'lucide-react'
import { to12HourTime } from '@/utils/date'
import type { Appointment } from '@/types'

function getStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const s = status.toUpperCase()
  if (s === 'CONFIRMED' || s === 'COMPLETED') return 'default'
  if (s === 'CANCELLED') return 'destructive'
  if (s === 'NO_SHOW') return 'outline'
  return 'secondary'
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export default function PatientProfilePage() {
  const navigate = useNavigate()
  const { id } = useParams()

  const { data: patient, isLoading: isLoadingPatient } = usePatient(id || '')
  const { data: appointmentsData, isLoading: isLoadingAppointments } = useAppointments({
    patientId: id || '',
    limit: 50,
  })
  const appointments = appointmentsData?.data || []

  if (isLoadingPatient) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!patient && !isLoadingPatient) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4">
        <p className="text-lg text-muted-foreground">Patient not found</p>
        <Button onClick={() => navigate(ROUTES.PATIENTS)}>Back to Patients</Button>
      </div>
    )
  }

  const initial = patient?.name ? patient.name.charAt(0).toUpperCase() : '?'
  const genderLabel = patient?.gender
    ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
    : 'N/A'

  const infoItems = [
    {
      label: 'Full Name',
      value: patient?.name || '—',
      icon: <User className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-pink',
    },
    {
      label: 'Mobile',
      value: patient?.mobile || '—',
      icon: <Phone className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-primary',
    },
    {
      label: 'Email',
      value: patient?.email || 'N/A',
      icon: <Mail className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-blue',
    },
    {
      label: 'Gender',
      value: genderLabel,
      icon: <User className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-teal',
    },
    {
      label: 'Date of Birth',
      value: patient?.dob || 'N/A',
      icon: <Calendar className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-orange',
    },
    {
      label: 'Notes',
      value: patient?.notes || 'No notes',
      icon: <FileText className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-green',
      wide: true,
    },
  ]

  return (
    /* Extra bottom padding on mobile to clear sticky action bar */
    <div className="space-y-6 pb-24 md:pb-0">
      {/* Desktop action buttons (hidden on mobile — replaced by sticky bar) */}
      <div className="hidden md:flex items-center justify-between gap-4 animate-in-up">
        <Button variant="ghost" onClick={() => navigate(ROUTES.PATIENTS)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button variant="outline" onClick={() => navigate(`${ROUTES.PATIENT_EDIT}/${id}`)}>
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </Button>
      </div>

      {/* Mobile: just a back button in the top-left */}
      <div className="flex items-center gap-3 md:hidden animate-in-up">
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl" onClick={() => navigate(ROUTES.PATIENTS)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="font-semibold text-lg">Patient Profile</h2>
      </div>

      {/* Hero Banner — tighter padding on mobile, smaller avatar */}
      <div className="animate-in-up delay-100 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 p-5 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-6">
          {/* Avatar — h-16 w-16 on mobile, h-20 w-20 on sm+ */}
          <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-full bg-white/20 text-2xl sm:text-3xl font-bold ring-4 ring-white/30">
            {initial}
          </div>

          <div className="text-center sm:text-left">
            <h1 className="text-xl sm:text-2xl font-bold">{patient?.name}</h1>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-mono">
                #{patient?.id.slice(0, 8)}
              </span>
              {patient?.gender && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs">
                  {genderLabel}
                </span>
              )}
              {patient?.dob && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs">
                  <Calendar className="h-3 w-3" />
                  {patient.dob}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info Grid — single column on mobile, 2-col on sm+ */}
      <div className="animate-in-up delay-200">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Patient Details
        </h2>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
          {infoItems.map((item, i) => (
            <div
              key={item.label}
              className={`rounded-2xl border border-border/60 bg-card p-4 flex items-start gap-3 animate-in-up ${item.wide ? 'sm:col-span-2' : ''}`}
              style={{ animationDelay: `${(i + 3) * 50}ms` }}
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.gradient}`}>
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-sm font-medium break-words">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Appointment History */}
      <div className="animate-in-up delay-300 rounded-2xl border border-border/60 bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl icon-gradient-blue">
            <Clock className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="font-semibold">Appointment History</h3>
            {!isLoadingAppointments && (
              <p className="text-xs text-muted-foreground">{appointments.length} appointment{appointments.length !== 1 ? 's' : ''}</p>
            )}
          </div>
        </div>

        {isLoadingAppointments ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : appointments.length > 0 ? (
          <div className="relative space-y-0">
            {/* Timeline line */}
            <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border/60" />

            {appointments.map((apt: Appointment, i: number) => (
              <div
                key={apt.id}
                className="relative flex gap-4 pb-4 last:pb-0 animate-in-up"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {/* Timeline dot */}
                <div className="relative z-10 mt-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-border/60 bg-card">
                  <div
                    className={`h-3 w-3 rounded-full ${
                      apt.status === 'COMPLETED'
                        ? 'bg-emerald-500'
                        : apt.status === 'CONFIRMED'
                          ? 'bg-blue-500'
                          : apt.status === 'CANCELLED'
                            ? 'bg-red-500'
                            : 'bg-muted-foreground'
                    }`}
                  />
                </div>

                {/* Card */}
                <div
                  className="flex-1 cursor-pointer rounded-xl border border-border/60 p-3 sm:p-4 transition-all hover:border-primary/30 hover:bg-accent/40 group"
                  onClick={() => navigate(`${ROUTES.APPOINTMENTS}/${apt.id}`)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">
                        {formatDate(apt.date)} &bull; {to12HourTime(apt.startTime)} – {to12HourTime(apt.endTime)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {apt.doctorName && (
                          <span className="flex items-center gap-1">
                            <Stethoscope className="h-3 w-3" />
                            {apt.doctorName}
                          </span>
                        )}
                        {apt.serviceName && <span>&bull; {apt.serviceName}</span>}
                        <span className="rounded bg-muted px-1.5 py-0.5">
                          {apt.type.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant={getStatusVariant(apt.status)} className="text-xs">
                        {apt.status.charAt(0).toUpperCase() + apt.status.slice(1).toLowerCase()}
                      </Badge>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity text-primary text-xs font-medium">
                        →
                      </span>
                    </div>
                  </div>

                  {/* Clinical data for completed appointments */}
                  {apt.status === 'COMPLETED' &&
                    (apt.diagnosis || apt.treatment || apt.followUpDays != null) && (
                      <div className="mt-3 border-t pt-3 space-y-1">
                        {apt.diagnosis && (
                          <div className="text-xs">
                            <span className="font-medium text-muted-foreground">Diagnosis: </span>
                            <span>{apt.diagnosis}</span>
                          </div>
                        )}
                        {apt.treatment && (
                          <div className="text-xs">
                            <span className="font-medium text-muted-foreground">Treatment: </span>
                            <span>{apt.treatment}</span>
                          </div>
                        )}
                        {apt.followUpDays != null && apt.followUpDays > 0 && (
                          <div className="text-xs">
                            <span className="font-medium text-muted-foreground">Follow-up: </span>
                            <span className="text-primary font-medium">{apt.followUpDays} days</span>
                          </div>
                        )}
                      </div>
                    )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-sm text-muted-foreground">
            No appointment history for this patient.
          </div>
        )}
      </div>

      {/* Sticky bottom action bar — mobile only */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border p-4 grid grid-cols-2 gap-3 md:hidden">
        <Button
          variant="outline"
          className="h-12 rounded-xl w-full"
          onClick={() => navigate(ROUTES.PATIENTS)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button
          className="h-12 rounded-xl w-full"
          onClick={() => navigate(`${ROUTES.PATIENT_EDIT}/${id}`)}
        >
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </Button>
      </div>
    </div>
  )
}
