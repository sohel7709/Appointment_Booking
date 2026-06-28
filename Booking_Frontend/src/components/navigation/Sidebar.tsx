import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/utils'
import { Button } from '@/components/ui'
import { useAuthStore, useUIStore } from '@/store'
import { ROUTES } from '@/constants'
import {
  Stethoscope,
  LayoutDashboard,
  Calendar,
  Users,
  UserCog,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  FileText,
  Clock,
  User,
  Activity,
  X,
  Building2,
  ShieldCheck,
  HeartPulse,
  Sparkles,
  MoreHorizontal,
  CreditCard,
  FlaskConical,
} from 'lucide-react'

const getMenuItems = (userId?: string) => ({
  patient: [
    { href: ROUTES.PATIENT_DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/patient/appointments', icon: Calendar, label: 'Appointments' },
    { href: '/patient/doctors', icon: Stethoscope, label: 'Doctors' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  doctor: [
    { href: ROUTES.DOCTOR_DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { href: ROUTES.DOCTOR_APPOINTMENTS, icon: Calendar, label: 'Appointments' },
    { href: ROUTES.CALENDAR, icon: FileText, label: 'Calendar' },
    { href: userId ? `${ROUTES.AVAILABILITY}/${userId}` : ROUTES.AVAILABILITY, icon: Clock, label: 'Availability' },
    { href: ROUTES.PATIENTS, icon: Users, label: 'Patients' },
    { href: ROUTES.PRESCRIPTIONS, icon: FlaskConical, label: 'Prescriptions', comingSoon: true },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  receptionist: [
    { href: ROUTES.RECEPTIONIST_DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { href: ROUTES.APPOINTMENTS, icon: Calendar, label: 'Appointments' },
    { href: ROUTES.APPOINTMENT_CREATE, icon: Calendar, label: 'New Appointment' },
    { href: ROUTES.PATIENTS, icon: Users, label: 'Patients' },
    { href: ROUTES.PRESCRIPTIONS, icon: FlaskConical, label: 'Prescriptions', comingSoon: true },
    { href: ROUTES.AVAILABILITY, icon: Clock, label: 'Availability' },
    { href: ROUTES.CALENDAR, icon: FileText, label: 'Calendar' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  clinic_admin: [
    { href: ROUTES.CLINIC_ADMIN_DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { href: ROUTES.APPOINTMENTS, icon: Calendar, label: 'Appointments' },
    { href: ROUTES.PATIENTS, icon: Users, label: 'Patients' },
    { href: ROUTES.PRESCRIPTIONS, icon: FlaskConical, label: 'Prescriptions', comingSoon: true },
    { href: ROUTES.CALENDAR, icon: FileText, label: 'Calendar' },
    { href: ROUTES.AVAILABILITY, icon: Clock, label: 'Availability' },
    { href: ROUTES.STAFF, icon: UserCog, label: 'Staff' },
    { href: ROUTES.CLINIC_SERVICES, icon: Stethoscope, label: 'Services' },
    { href: ROUTES.CLINIC_AUDIT_LOGS, icon: Activity, label: 'Activity Logs' },
    { href: ROUTES.SETTINGS, icon: Settings, label: 'Settings' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  super_admin: [
    { href: ROUTES.SUPER_ADMIN_DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { href: ROUTES.CLINICS, icon: Building2, label: 'Clinics' },
    { href: ROUTES.ADMIN_USERS, icon: Users, label: 'Users' },
    { href: ROUTES.CLINIC_SUBSCRIPTIONS, icon: CreditCard, label: 'Subscriptions' },
    { href: ROUTES.SUBSCRIPTION_PLANS, icon: CreditCard, label: 'Plans' },
    { href: ROUTES.AUDIT_LOGS, icon: FileText, label: 'Audit Logs' },
    { href: ROUTES.SYSTEM_SETTINGS, icon: Settings, label: 'Settings' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
})

/** Top items shown in the mobile bottom tab bar (max 4, + More) */
const getBottomTabItems = (_userId?: string) => ({
  patient: [
    { href: ROUTES.PATIENT_DASHBOARD, icon: LayoutDashboard, label: 'Home' },
    { href: '/patient/appointments', icon: Calendar, label: 'Appointments' },
    { href: '/patient/doctors', icon: Stethoscope, label: 'Doctors' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  doctor: [
    { href: ROUTES.DOCTOR_DASHBOARD, icon: LayoutDashboard, label: 'Home' },
    { href: ROUTES.DOCTOR_APPOINTMENTS, icon: Calendar, label: 'Schedule' },
    { href: ROUTES.PATIENTS, icon: Users, label: 'Patients' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  receptionist: [
    { href: ROUTES.RECEPTIONIST_DASHBOARD, icon: LayoutDashboard, label: 'Home' },
    { href: ROUTES.APPOINTMENTS, icon: Calendar, label: 'Appointments' },
    { href: ROUTES.PATIENTS, icon: Users, label: 'Patients' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  clinic_admin: [
    { href: ROUTES.CLINIC_ADMIN_DASHBOARD, icon: LayoutDashboard, label: 'Home' },
    { href: ROUTES.APPOINTMENTS, icon: Calendar, label: 'Appointments' },
    { href: ROUTES.PATIENTS, icon: Users, label: 'Patients' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
  super_admin: [
    { href: ROUTES.SUPER_ADMIN_DASHBOARD, icon: LayoutDashboard, label: 'Home' },
    { href: ROUTES.CLINICS, icon: Building2, label: 'Clinics' },
    { href: ROUTES.ADMIN_USERS, icon: Users, label: 'Users' },
    { href: ROUTES.PROFILE, icon: User, label: 'Profile' },
  ],
})

const roleConfig: Record<string, {
  label: string
  icon: typeof ShieldCheck
  gradient: string
  badge: string
  activeText: string
}> = {
  patient: {
    label: 'Patient',
    icon: HeartPulse,
    gradient: 'from-violet-500 to-purple-600',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    activeText: 'text-violet-600 dark:text-violet-400',
  },
  doctor: {
    label: 'Doctor',
    icon: Stethoscope,
    gradient: 'from-emerald-500 to-teal-600',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    activeText: 'text-emerald-600 dark:text-emerald-400',
  },
  receptionist: {
    label: 'Reception',
    icon: UserCog,
    gradient: 'from-amber-500 to-orange-500',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    activeText: 'text-amber-600 dark:text-amber-400',
  },
  clinic_admin: {
    label: 'Clinic Admin',
    icon: Building2,
    gradient: 'from-sky-500 to-blue-600',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    activeText: 'text-sky-600 dark:text-sky-400',
  },
  super_admin: {
    label: 'Super Admin',
    icon: ShieldCheck,
    gradient: 'from-indigo-500 to-violet-600',
    badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    activeText: 'text-indigo-600 dark:text-indigo-400',
  },
}

export function Sidebar() {
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { sidebarCollapsed, toggleSidebarCollapse, sidebarOpen, setSidebarOpen } = useUIStore()

  const role = user?.role || 'patient'
  const items = getMenuItems(user?.id)[role as keyof ReturnType<typeof getMenuItems>] || getMenuItems().patient
  const bottomItems = getBottomTabItems(user?.id as string | undefined)[role as keyof ReturnType<typeof getBottomTabItems>] || getBottomTabItems().patient
  const rc = roleConfig[role] || roleConfig.patient
  const RoleIcon = rc.icon

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()
    : 'U'

  return (
    <>
      {/* ── Mobile overlay (behind slide-over) ── */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-foreground/50 backdrop-blur-sm transition-all duration-300 md:hidden',
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'pointer-events-none opacity-0'
        )}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      {/* ── Desktop sidebar (hidden on mobile) ── */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 hidden md:flex h-screen flex-col bg-card border-r border-border/60',
          'transition-all duration-300 ease-smooth',
          sidebarCollapsed ? 'md:w-[70px]' : 'md:w-[240px]',
          'shadow-none'
        )}
      >
        {/* Logo header */}
        <div className={cn(
          'flex h-[60px] shrink-0 items-center border-b border-border/60 px-4',
          sidebarCollapsed ? 'justify-center' : 'justify-between'
        )}>
          {!sidebarCollapsed ? (
            <Link to={ROUTES.HOME} className="flex items-center gap-2.5 overflow-hidden">
              <div className="relative shrink-0">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient shadow-brand">
                  <Stethoscope className="h-5 w-5 text-white" />
                </div>
                <Sparkles className="absolute -top-1 -right-1 h-3 w-3 text-amber-400" />
              </div>
              <div className="overflow-hidden">
                <span className="block text-base font-bold tracking-tight">ClinicFlow</span>
                <span className="block text-[10px] font-medium text-muted-foreground -mt-0.5">
                  Healthcare Platform
                </span>
              </div>
            </Link>
          ) : (
            <Link to={ROUTES.HOME}>
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient shadow-brand">
                <Stethoscope className="h-5 w-5 text-white" />
              </div>
            </Link>
          )}
        </div>

        {/* Role badge */}
        {!sidebarCollapsed && (
          <div className="px-3 pt-3">
            <div className={cn(
              'flex items-center gap-2 rounded-xl px-3 py-2',
              'bg-gradient-to-r',
              rc.gradient,
              'text-white'
            )}>
              <RoleIcon className="h-4 w-4 shrink-0" />
              <span className="text-xs font-semibold tracking-wide">{rc.label}</span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {!sidebarCollapsed && (
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
              Navigation
            </p>
          )}
          <ul className="space-y-0.5">
            {items.map((item, index) => {
              const isActive =
                location.pathname === item.href ||
                location.pathname.startsWith(item.href + '/')
              const comingSoon = 'comingSoon' in item && item.comingSoon
              return (
                <li
                  key={item.href}
                  className="animate-slide-in"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <Link
                    to={item.href}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={cn(
                      'group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium',
                      'transition-all duration-200',
                      sidebarCollapsed ? 'md:justify-center md:px-2' : 'gap-3',
                      isActive
                        ? ['bg-gradient-to-r text-white shadow-sm', rc.gradient]
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <item.icon
                      className={cn(
                        'h-[1.1rem] w-[1.1rem] shrink-0 transition-transform duration-200',
                        !isActive && 'group-hover:scale-110'
                      )}
                    />
                    {!sidebarCollapsed && (
                      <>
                        <span className="truncate">{item.label}</span>
                        {comingSoon && (
                          <span className="ml-auto shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                            Soon
                          </span>
                        )}
                      </>
                    )}
                    {isActive && !sidebarCollapsed && !comingSoon && (
                      <div className="ml-auto h-1.5 w-1.5 rounded-full bg-white/60" />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Footer: user + logout */}
        <div className="shrink-0 border-t border-border/60 p-2 space-y-1">
          {/* User info */}
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 mb-1">
              <div className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white',
                'bg-gradient-to-br',
                rc.gradient
              )}>
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {user ? `${user.firstName} ${user.lastName}` : 'User'}
                </p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          )}

          <Button
            variant="ghost"
            className={cn(
              'w-full text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors',
              sidebarCollapsed ? 'md:justify-center md:px-2' : 'justify-start gap-2'
            )}
            onClick={logout}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </Button>

          {/* Collapse toggle — desktop only */}
          <Button
            variant="ghost"
            size="sm"
            className="hidden w-full text-muted-foreground md:flex md:justify-center gap-1.5"
            onClick={toggleSidebarCollapse}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span className="text-xs">Collapse</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* ── Mobile slide-over (full menu) ── */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 md:hidden h-screen w-[280px] flex flex-col bg-card border-r border-border/60',
          'transition-all duration-300 ease-smooth shadow-xl',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Slide-over header */}
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-border/60 px-4">
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5 overflow-hidden" onClick={() => setSidebarOpen(false)}>
            <div className="relative shrink-0">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient shadow-brand">
                <Stethoscope className="h-5 w-5 text-white" />
              </div>
              <Sparkles className="absolute -top-1 -right-1 h-3 w-3 text-amber-400" />
            </div>
            <div className="overflow-hidden">
              <span className="block text-base font-bold tracking-tight">ClinicFlow</span>
              <span className="block text-[10px] font-medium text-muted-foreground -mt-0.5">
                Healthcare Platform
              </span>
            </div>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Role badge */}
        <div className="px-3 pt-3">
          <div className={cn(
            'flex items-center gap-2 rounded-xl px-3 py-2',
            'bg-gradient-to-r',
            rc.gradient,
            'text-white'
          )}>
            <RoleIcon className="h-4 w-4 shrink-0" />
            <span className="text-xs font-semibold tracking-wide">{rc.label}</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
            Navigation
          </p>
          <ul className="space-y-0.5">
            {items.map((item, index) => {
              const isActive =
                location.pathname === item.href ||
                location.pathname.startsWith(item.href + '/')
              const comingSoon = 'comingSoon' in item && item.comingSoon
              return (
                <li
                  key={item.href}
                  className="animate-slide-in"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <Link
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                      'transition-all duration-200',
                      isActive
                        ? ['bg-gradient-to-r text-white shadow-sm', rc.gradient]
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <item.icon
                      className={cn(
                        'h-[1.1rem] w-[1.1rem] shrink-0 transition-transform duration-200',
                        !isActive && 'group-hover:scale-110'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {comingSoon && (
                      <span className="ml-auto shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                        Soon
                      </span>
                    )}
                    {isActive && !comingSoon && (
                      <div className="ml-auto h-1.5 w-1.5 rounded-full bg-white/60" />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Slide-over footer */}
        <div className="shrink-0 border-t border-border/60 p-2 space-y-1">
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 mb-1">
            <div className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white',
              'bg-gradient-to-br',
              rc.gradient
            )}>
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {user ? `${user.firstName} ${user.lastName}` : 'User'}
              </p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <Button
            variant="ghost"
            className="w-full justify-start gap-2 text-muted-foreground hover:text-danger hover:bg-danger/10 transition-colors"
            onClick={() => { setSidebarOpen(false); logout() }}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* ── Mobile bottom tab bar ── */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-card border-t border-border/60 flex items-center justify-around px-2 py-2 safe-area-pb">
        {bottomItems.map((item) => {
          const isActive =
            location.pathname === item.href ||
            location.pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex flex-col items-center gap-0.5 flex-1 py-1.5 rounded-xl transition-all min-h-[44px] justify-center',
                isActive
                  ? rc.activeText
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <item.icon className={cn('h-5 w-5', isActive && 'scale-110')} />
              <span className={cn('text-[10px] font-medium leading-none', isActive && 'font-semibold')}>
                {item.label}
              </span>
              {isActive && (
                <span className={cn('h-1 w-4 rounded-full bg-gradient-to-r', rc.gradient)} />
              )}
            </Link>
          )
        })}

        {/* More tab — opens slide-over */}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center gap-0.5 flex-1 py-1.5 rounded-xl transition-all min-h-[44px] justify-center text-muted-foreground hover:text-foreground"
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="text-[10px] font-medium leading-none">More</span>
        </button>
      </nav>
    </>
  )
}
