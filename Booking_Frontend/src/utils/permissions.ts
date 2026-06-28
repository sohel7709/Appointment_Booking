import { ROLE_PERMISSIONS, type Permission } from '@/constants/roles'
import type { UserRole } from '@/types/user'

export function hasPermission(role: UserRole | null, permission: Permission): boolean {
  if (!role) return false
  const permissions = ROLE_PERMISSIONS[role]
  return permissions?.includes(permission) ?? false
}

export function hasAnyPermission(role: UserRole | null, permissions: Permission[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission))
}

export function hasAllPermissions(role: UserRole | null, permissions: Permission[]): boolean {
  return permissions.every((permission) => hasPermission(role, permission))
}

export function getPermissions(role: UserRole | null): Permission[] {
  if (!role) return []
  return (ROLE_PERMISSIONS[role] || []) as Permission[]
}