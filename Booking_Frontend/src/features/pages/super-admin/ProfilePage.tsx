import { useState } from 'react'
import { useAuthStore } from '@/store'
import { Button } from '@/components/ui'
import { Input } from '@/components/ui'
import { Label } from '@/components/ui'
import { getInitials } from '@/utils'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants'
import { useClinicSettings } from '@/services/queries/useSettings'
import { apiClient, API_ENDPOINTS } from '@/services/api'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Mail,
  Calendar,
  Shield,
  User,
  Building2,
  Fingerprint,
  Eye,
  EyeOff,
  Loader2,
  KeyRound,
} from 'lucide-react'

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  clinic_admin: 'Clinic Admin',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  patient: 'Patient',
}

const ROLE_GRADIENT: Record<string, string> = {
  super_admin: 'from-indigo-500 to-violet-600',
  clinic_admin: 'from-sky-500 to-blue-600',
  doctor: 'from-emerald-500 to-teal-600',
  receptionist: 'from-amber-500 to-orange-500',
  patient: 'from-violet-500 to-purple-600',
}

const ROLE_ICON_GRADIENT: Record<string, string> = {
  super_admin: 'icon-gradient-primary',
  clinic_admin: 'icon-gradient-blue',
  doctor: 'icon-gradient-green',
  receptionist: 'icon-gradient-orange',
  patient: 'icon-gradient-pink',
}

function getPasswordStrength(password: string): 0 | 1 | 2 | 3 {
  if (password.length === 0) return 0
  if (password.length < 8) return 1
  if (!/[A-Z]/.test(password)) return 1
  if (!/[0-9]/.test(password)) return 2
  return 3
}

const STRENGTH_LABEL = ['', 'Weak', 'Fair', 'Strong']
const STRENGTH_COLOR = ['', 'bg-red-500', 'bg-amber-400', 'bg-emerald-500']

export default function ProfilePage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()

  const { data: clinicSettings } = useClinicSettings(user?.clinicId, {
    enabled: !!user?.clinicId && !user?.clinicName,
  })
  const clinicName = user?.clinicName || clinicSettings?.clinicName || clinicSettings?.name || null

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')

  if (!user) return null

  const dashboardRoute =
    user.role === 'clinic_admin'
      ? ROUTES.CLINIC_ADMIN_DASHBOARD
      : user.role === 'super_admin'
        ? ROUTES.SUPER_ADMIN_DASHBOARD
        : user.role === 'doctor'
          ? ROUTES.DOCTOR_DASHBOARD
          : user.role === 'receptionist'
            ? ROUTES.RECEPTIONIST_DASHBOARD
            : user.role === 'patient'
              ? ROUTES.PATIENT_DASHBOARD
              : ROUTES.HOME

  const hasClinic = user.clinicId && ['doctor', 'receptionist', 'clinic_admin'].includes(user.role)

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) return 'Password must be at least 8 characters'
    if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter'
    if (!/[0-9]/.test(password)) return 'Password must contain at least one number'
    return null
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError('')

    const validationError = validatePassword(newPassword)
    if (validationError) {
      setPasswordError(validationError)
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }

    setIsChangingPassword(true)
    try {
      await apiClient.patch(API_ENDPOINTS.PROFILE.CHANGE_PASSWORD, {
        currentPassword,
        newPassword,
        confirmPassword,
      })

      toast.success('Password changed successfully', { description: 'Your password has been updated.' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string }
      const message = err?.response?.data?.message || err?.message || 'Failed to change password'
      setPasswordError(message)
      toast.error(message)
    } finally {
      setIsChangingPassword(false)
    }
  }

  const roleGradient = ROLE_GRADIENT[user.role] || 'from-indigo-500 to-violet-600'
  const roleIconGradient = ROLE_ICON_GRADIENT[user.role] || 'icon-gradient-primary'
  const passwordStrength = getPasswordStrength(newPassword)

  const infoItems = [
    {
      label: 'Full Name',
      value: `${user.firstName} ${user.lastName}`,
      icon: <User className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-primary',
    },
    {
      label: 'Email',
      value: user.email,
      icon: <Mail className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-blue',
    },
    {
      label: 'Role',
      value: ROLE_LABELS[user.role] || user.role.replace('_', ' '),
      icon: <Shield className="h-4 w-4 text-white" />,
      gradient: roleIconGradient,
    },
    {
      label: 'User ID',
      value: user.id,
      mono: true,
      icon: <Fingerprint className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-teal',
    },
    ...(hasClinic
      ? [
          {
            label: 'Clinic Name',
            value: clinicName || '—',
            icon: <Building2 className="h-4 w-4 text-white" />,
            gradient: 'icon-gradient-green',
          },
          {
            label: 'Clinic ID',
            value: user.clinicId || '—',
            mono: true,
            icon: <Fingerprint className="h-4 w-4 text-white" />,
            gradient: 'icon-gradient-orange',
          },
        ]
      : []),
    {
      label: 'Member Since',
      value: new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      icon: <Calendar className="h-4 w-4 text-white" />,
      gradient: 'icon-gradient-pink',
    },
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Back button */}
      <div className="animate-in-up">
        <Button variant="ghost" onClick={() => navigate(dashboardRoute)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>

      {/* Hero Banner */}
      <div className={`animate-in-up delay-100 rounded-2xl bg-gradient-to-br ${roleGradient} p-5 sm:p-8 text-white shadow-lg`}>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
          {/* Avatar */}
          <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-full bg-white/20 text-xl sm:text-2xl font-bold text-white ring-4 ring-white/30">
            {getInitials(user.firstName, user.lastName)}
          </div>

          <div className="text-center sm:text-left">
            <h1 className="text-xl sm:text-2xl font-bold">
              {user.firstName} {user.lastName}
            </h1>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {/* Role badge */}
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-sm font-medium">
                <Shield className="h-3.5 w-3.5" />
                {ROLE_LABELS[user.role] || user.role}
              </span>

              {/* Joined date chip */}
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-sm">
                <Calendar className="h-3.5 w-3.5" />
                Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="animate-in-up delay-200">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Account Details
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {infoItems.map((item, i) => (
            <div
              key={item.label}
              className={`rounded-2xl border border-border/60 bg-card p-4 flex items-center gap-3 animate-in-up`}
              style={{ animationDelay: `${(i + 3) * 50}ms` }}
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.gradient}`}>
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p
                  className={`truncate text-sm font-medium ${item.mono ? 'font-mono text-xs' : ''}`}
                  title={item.value ?? undefined}
                >
                  {item.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Change Password */}
      <div className="animate-in-up delay-300 rounded-2xl border border-border/60 bg-card p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl icon-gradient-primary">
            <KeyRound className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Change Password</h2>
            <p className="text-xs text-muted-foreground">
              Must be 8+ characters with one uppercase letter and one number.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          {/* Current Password */}
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword" className="text-sm">Current Password</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                required
                className="pr-10 rounded-xl"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3 text-muted-foreground"
                onClick={() => setShowCurrent(!showCurrent)}
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* New + Confirm stack on mobile, side-by-side on sm+ */}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
            {/* New Password */}
            <div className="space-y-1.5">
              <Label htmlFor="newPassword" className="text-sm">New Password</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  className="pr-10 rounded-xl"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 text-muted-foreground"
                  onClick={() => setShowNew(!showNew)}
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>

              {/* Strength bar */}
              {newPassword.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                          passwordStrength >= level
                            ? STRENGTH_COLOR[passwordStrength]
                            : 'bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-xs font-medium ${
                    passwordStrength === 1 ? 'text-red-500' :
                    passwordStrength === 2 ? 'text-amber-500' :
                    'text-emerald-500'
                  }`}>
                    {STRENGTH_LABEL[passwordStrength]}
                  </p>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-sm">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  className="pr-10 rounded-xl"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 text-muted-foreground"
                  onClick={() => setShowConfirm(!showConfirm)}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>

          {/* Error message */}
          {passwordError && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-2 text-sm text-destructive">
              {passwordError}
            </p>
          )}

          <Button
            type="submit"
            className="w-full rounded-xl"
            disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
          >
            {isChangingPassword ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Changing Password…
              </>
            ) : (
              'Change Password'
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
