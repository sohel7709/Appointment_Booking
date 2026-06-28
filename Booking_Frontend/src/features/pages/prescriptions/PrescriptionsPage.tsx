import { useState, type FormEvent } from 'react'
import {
  FlaskConical,
  Pill,
  ClipboardList,
  Bell,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  History,
  Share2,
  Printer,
  Search,
  AlertTriangle,
  Stethoscope,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { cn } from '@/utils'

const plannedFeatures = [
  {
    icon: ClipboardList,
    title: 'Digital Prescriptions',
    description: 'Create, edit, and sign prescriptions digitally — no more paper forms.',
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
  },
  {
    icon: Pill,
    title: 'Drug Database',
    description: 'Search a comprehensive medication database with dosage guidance and interactions.',
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-900/20',
  },
  {
    icon: AlertTriangle,
    title: 'Interaction Checker',
    description: 'Automatic drug-drug and drug-allergy interaction alerts before signing.',
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
  },
  {
    icon: History,
    title: 'Prescription History',
    description: 'Full per-patient prescription timeline with refill tracking.',
    color: 'text-violet-600 dark:text-violet-400',
    bg: 'bg-violet-50 dark:bg-violet-900/20',
  },
  {
    icon: Share2,
    title: 'WhatsApp Delivery',
    description: 'Send the prescription directly to the patient\'s WhatsApp — no printing needed.',
    color: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-900/20',
  },
  {
    icon: Printer,
    title: 'Print & PDF Export',
    description: 'Clinic-branded PDF with digital signature for pharmacies and records.',
    color: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-900/20',
  },
  {
    icon: ShieldCheck,
    title: 'Controlled Substance Logging',
    description: 'Audit trail for controlled medications, auto-flagged for compliance.',
    color: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-900/20',
  },
  {
    icon: Search,
    title: 'Smart Templates',
    description: 'Save frequently used prescription templates for common diagnoses.',
    color: 'text-indigo-600 dark:text-indigo-400',
    bg: 'bg-indigo-50 dark:bg-indigo-900/20',
  },
]

const timeline = [
  { phase: 'Design & Research', status: 'done',       label: 'Q2 2026' },
  { phase: 'Drug Database Integration', status: 'active', label: 'Q3 2026' },
  { phase: 'Digital Signing & PDF',     status: 'upcoming', label: 'Q3 2026' },
  { phase: 'WhatsApp Delivery',         status: 'upcoming', label: 'Q4 2026' },
  { phase: 'Interaction Checker',       status: 'upcoming', label: 'Q4 2026' },
  { phase: 'Beta Release',             status: 'upcoming', label: 'Q1 2027' },
]

export default function PrescriptionsPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function handleNotify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitted(true)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ── Hero banner ──────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl mx-4 mt-4 mb-8 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 px-6 py-14 text-white shadow-xl md:mx-0 md:rounded-3xl md:px-14 md:py-20">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.03] blur-2xl" />

        <div className="relative flex flex-col items-center text-center">
          {/* Badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span className="text-xs font-semibold tracking-widest uppercase text-white/90">
              Coming Soon
            </span>
          </div>

          {/* Icon */}
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur-sm md:h-24 md:w-24">
            <FlaskConical className="h-10 w-10 md:h-12 md:w-12" />
          </div>

          <h1 className="mb-4 text-3xl font-bold tracking-tight md:text-5xl">
            Prescriptions
          </h1>
          <p className="mb-8 max-w-2xl text-base text-white/80 md:text-lg leading-relaxed">
            A complete digital prescriptions module — built for doctors, integrated with patient records,
            WhatsApp delivery, and a smart drug interaction checker.
            <span className="ml-2 font-semibold text-amber-300">Coming Q4 2026.</span>
          </p>

          {/* Notify form */}
          <div className="w-full max-w-md">
            {!submitted ? (
              <form
                onSubmit={handleNotify}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  className="h-11 flex-1 border-white/20 bg-white/10 text-white placeholder:text-white/50 focus:border-white/60 focus:ring-white/20 backdrop-blur-sm"
                />
                <Button
                  type="submit"
                  className="h-11 gap-2 bg-white text-emerald-700 font-semibold hover:bg-white/90 shrink-0"
                >
                  <Bell className="h-4 w-4" />
                  Notify Me
                </Button>
              </form>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 backdrop-blur-sm">
                <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                <span className="text-sm font-medium text-white">
                  You're on the list! We'll notify you when it launches.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 md:px-0 space-y-10 pb-16">
        {/* ── Planned features grid ──────────────────────────────────── */}
        <section>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-foreground">What's being built</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Every feature designed with Indian clinic workflows in mind
              </p>
            </div>
            <Badge
              variant="outline"
              className="hidden sm:flex gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400"
            >
              <Sparkles className="h-3 w-3" />
              8 features
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plannedFeatures.map((feature, i) => (
              <Card
                key={feature.title}
                className={cn(
                  'group border border-border/60 hover:border-emerald-200 dark:hover:border-emerald-800',
                  'hover:shadow-md transition-all duration-300',
                  'animate-fade-in',
                )}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <CardContent className="p-5">
                  <div className={cn('mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl', feature.bg)}>
                    <feature.icon className={cn('h-5 w-5', feature.color)} />
                  </div>
                  <h3 className="mb-1 text-sm font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* ── Development timeline ───────────────────────────────────── */}
        <section>
          <div className="mb-6">
            <h2 className="text-xl font-bold text-foreground">Development Timeline</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Track where we are in building this feature
            </p>
          </div>

          <Card className="border border-border/60">
            <CardContent className="p-6">
              <ol className="relative space-y-0">
                {timeline.map((item, i) => {
                  const isLast = i === timeline.length - 1
                  return (
                    <li key={item.phase} className="flex gap-4 pb-6 last:pb-0">
                      {/* Connector */}
                      <div className="relative flex flex-col items-center">
                        <div
                          className={cn(
                            'z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                            item.status === 'done'
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : item.status === 'active'
                                ? 'border-amber-400 bg-amber-400 text-white animate-pulse'
                                : 'border-border bg-background text-muted-foreground',
                          )}
                        >
                          {item.status === 'done' ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : item.status === 'active' ? (
                            <Stethoscope className="h-3.5 w-3.5" />
                          ) : (
                            <span>{i + 1}</span>
                          )}
                        </div>
                        {!isLast && (
                          <div
                            className={cn(
                              'mt-1 w-0.5 flex-1',
                              item.status === 'done'
                                ? 'bg-emerald-200 dark:bg-emerald-800'
                                : 'bg-border',
                            )}
                          />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex flex-1 items-start justify-between gap-4 pt-1">
                        <div>
                          <p
                            className={cn(
                              'text-sm font-semibold',
                              item.status === 'done'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : item.status === 'active'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-muted-foreground',
                            )}
                          >
                            {item.phase}
                          </p>
                          {item.status === 'active' && (
                            <span className="text-xs text-amber-500 font-medium">In progress</span>
                          )}
                          {item.status === 'done' && (
                            <span className="text-xs text-emerald-500 font-medium">Completed</span>
                          )}
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            'shrink-0 text-xs',
                            item.status === 'done'
                              ? 'border-emerald-200 text-emerald-600 bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:bg-emerald-900/20'
                              : item.status === 'active'
                                ? 'border-amber-200 text-amber-600 bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:bg-amber-900/20'
                                : 'text-muted-foreground',
                          )}
                        >
                          {item.label}
                        </Badge>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </CardContent>
          </Card>
        </section>

        {/* ── CTA / feedback strip ──────────────────────────────────── */}
        <section>
          <Card className="border border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 dark:border-emerald-900/40 dark:from-emerald-950/30 dark:to-teal-950/30">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-8 text-center sm:flex-row sm:text-left">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 shadow-md">
                <FlaskConical className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-foreground">
                  Have a feature request?
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Tell us what you need from the prescriptions module — your clinic's workflow shapes our roadmap.
                </p>
              </div>
              <Button
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                onClick={() => window.open('mailto:pathansp1234@gmail.com?subject=Prescriptions Feature Request', '_blank')}
              >
                Share Feedback
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}
