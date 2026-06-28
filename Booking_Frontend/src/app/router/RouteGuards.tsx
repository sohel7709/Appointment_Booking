import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store'
import { ROUTES, ROLE_ROUTES } from '@/constants'
import type { UserRole } from '@/types'
import type { Permission } from '@/constants'
import { LoadingScreen } from '@/components/feedback'
import { ROLE_PERMISSIONS } from '@/constants/roles'

interface PublicRouteProps {
  children: React.ReactNode
}

export function PublicRoute({ children }: PublicRouteProps) {
  const { user, isAuthenticated } = useAuthStore()

  if (isAuthenticated && user) {
    const redirectPath = userToDashboardPath(user)
    return <Navigate to={redirectPath} replace />
  }

  return <>{children}</>
}

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuthStore()
  const location = useLocation()

  if (isLoading) {
    return <LoadingScreen message="Checking authentication..." />
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />
  }

  // If specific roles are required, check them (case-insensitive)
  if (allowedRoles && allowedRoles.length > 0) {
    if (!user || !allowedRoles.map(r => r.toLowerCase()).includes(user.role.toLowerCase())) {
      return <Navigate to={ROUTES.FORBIDDEN} replace />
    }
  }

  return <>{children}</>
}

interface RoleBasedRouteProps {
  children: React.ReactNode
  allowedRoles: UserRole[]
}

export function RoleBasedRoute({ children, allowedRoles }: RoleBasedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuthStore()
  const location = useLocation()

  if (isLoading) {
    return <LoadingScreen message="Loading..." />
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />
  }

  if (!allowedRoles.map(r => r.toLowerCase()).includes(user.role.toLowerCase())) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />
  }

  return <>{children}</>
}

interface GuestRouteProps {
  children: React.ReactNode
}

export function GuestRoute({ children }: GuestRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return <LoadingScreen message="Loading..." />
  }

  if (isAuthenticated && user) {
    const redirectPath = userToDashboardPath(user)
    return <Navigate to={redirectPath} replace />
  }

  return <>{children}</>
}

function userToDashboardPath(user: { role: UserRole } | null): string {
  if (!user) return ROUTES.LOGIN
  const key = user.role.toLowerCase() as keyof typeof ROLE_ROUTES
  return ROLE_ROUTES[key]?.[0] || ROUTES.LOGIN
}

interface PermissionGuardProps {
  children: React.ReactNode
  requiredPermission: Permission
}

export function PermissionGuard({ children, requiredPermission }: PermissionGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return <LoadingScreen message="Checking permissions..." />
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  const roleKey = user.role.toLowerCase() as keyof typeof ROLE_PERMISSIONS
  const userPermissions = ROLE_PERMISSIONS[roleKey] || []
  if (!userPermissions.includes(requiredPermission)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />
  }

  return <>{children}</>
}
