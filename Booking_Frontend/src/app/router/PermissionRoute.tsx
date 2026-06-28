import type { Permission } from '@/constants'
import type { ReactNode } from 'react'
import { PermissionGuard } from './RouteGuards'

export function PermissionRoute({
  requiredPermission,
  children,
}: {
  requiredPermission: Permission
  children: ReactNode
}) {
  return <PermissionGuard requiredPermission={requiredPermission}>{children}</PermissionGuard>
}
