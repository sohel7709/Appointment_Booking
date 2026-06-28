import { useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store'
import { ROUTES } from '@/constants'
import { toast } from 'sonner'

// Session timeout in milliseconds (30 minutes)
const SESSION_TIMEOUT = 30 * 60 * 1000

// Warning time before session expires (5 minutes)
const WARNING_TIME = 5 * 60 * 1000

interface UseSessionOptions {
  /** Session timeout in milliseconds. Defaults to 30 minutes */
  sessionTimeout?: number
  /** Time before expiration to show warning. Defaults to 5 minutes */
  warningTime?: number
  /** Callback when session is about to expire */
  onExpiring?: () => void
  /** Callback when session expires */
  onExpired?: () => void
}

export function useSession(options: UseSessionOptions = {}) {
  const {
    sessionTimeout = SESSION_TIMEOUT,
    warningTime = WARNING_TIME,
    onExpiring,
    onExpired,
  } = options

  const navigate = useNavigate()
  const { isAuthenticated, logout, token } = useAuthStore()
  const lastActivityRef = useRef<number>(Date.now())
  const warningShownRef = useRef<boolean>(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Reset activity timer
  const resetActivityTimer = useCallback(() => {
    lastActivityRef.current = Date.now()
    warningShownRef.current = false

    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
  }, [])

  // Handle session expiration
  const handleExpiration = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    logout()
    onExpired?.()
    toast.error('Your session has expired. Please log in again.')
    navigate(ROUTES.LOGIN)
  }, [logout, onExpired, navigate])

  // Handle session warning
  const handleWarning = useCallback(() => {
    if (!warningShownRef.current) {
      warningShownRef.current = true
      onExpiring?.()
      toast.warning('Your session will expire soon. Save your work.')
    }
  }, [onExpiring])

  // Check session status
  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      return
    }

    // Set timer for warning
    timerRef.current = setTimeout(() => {
      handleWarning()
    }, sessionTimeout - warningTime)

    // Set timer for expiration
    const expirationTimer = setTimeout(() => {
      handleExpiration()
    }, sessionTimeout)

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      clearTimeout(expirationTimer)
    }
  }, [isAuthenticated, token, sessionTimeout, warningTime, handleWarning, handleExpiration])

  // Track user activity
  useEffect(() => {
    if (!isAuthenticated) return

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart']

    const handleActivity = () => {
      const timeSinceLastActivity = Date.now() - lastActivityRef.current

      // Only reset if user was active after the warning would have shown
      if (timeSinceLastActivity > sessionTimeout - warningTime) {
        resetActivityTimer()
      }
    }

    events.forEach((event) => {
      window.addEventListener(event, handleActivity)
    })

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, handleActivity)
      })
    }
  }, [isAuthenticated, sessionTimeout, warningTime, resetActivityTimer])

  // Extend session (for manual extension)
  const extendSession = useCallback(() => {
    resetActivityTimer()
    toast.success('Session extended')
  }, [resetActivityTimer])

  return {
    extendSession,
    isAuthenticated,
  }
}

// Hook to get token info
export function useTokenInfo() {
  const { token, refreshToken } = useAuthStore()

  const getTokenPayload = <T = unknown>(tokenString: string): T | null => {
    try {
      const payload = tokenString.split('.')[1]
      if (!payload) return null
      return JSON.parse(atob(payload)) as T
    } catch {
      return null
    }
  }

  const tokenPayload = getTokenPayload<{ exp?: number }>(token || '')
  const refreshTokenPayload = getTokenPayload<{ exp?: number }>(refreshToken || '')

  const isTokenExpired = tokenPayload
    ? tokenPayload.exp
      ? tokenPayload.exp * 1000 < Date.now()
      : false
    : true

  const isRefreshTokenExpired = refreshTokenPayload
    ? refreshTokenPayload.exp
      ? refreshTokenPayload.exp * 1000 < Date.now()
      : false
    : true

  return {
    isTokenExpired,
    isRefreshTokenExpired,
    hasValidToken: !!token && !isTokenExpired,
    hasValidRefreshToken: !!refreshToken && !isRefreshTokenExpired,
  }
}