import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui'
import { useAuthStore, useUIStore } from '@/store'
import { getInitials } from '@/utils'
import { ROUTES } from '@/constants'
import { toast } from 'sonner'
import { Menu, Sun, Moon, LogOut, User, Settings, Search, X } from 'lucide-react'
import { NotificationDropdown } from './NotificationDropdown'
import { cn } from '@/utils'

interface TopbarProps {
  title?: string
  subtitle?: string
}

const roleGradient: Record<string, string> = {
  patient: 'from-violet-500 to-purple-600',
  doctor: 'from-emerald-500 to-teal-600',
  receptionist: 'from-amber-500 to-orange-500',
  clinic_admin: 'from-sky-500 to-blue-600',
  super_admin: 'from-indigo-500 to-violet-600',
}

export function Topbar({ title, subtitle }: TopbarProps) {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { toggleSidebar, toggleTheme, theme } = useUIStore()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')

  const role = user?.role || 'patient'
  const gradient = roleGradient[role] || roleGradient.super_admin

  const handleLogout = () => {
    logout()
    toast.success('Signed out successfully. See you soon!', {
      description: 'Your session has been safely ended.',
    })
    navigate(ROUTES.LOGIN)
  }

  const isDark = theme === 'dark'

  return (
    <header className={cn(
      'sticky top-0 z-30 flex h-[60px] items-center justify-between px-4 md:px-5',
      'border-b border-border/60 bg-background/95 backdrop-blur-xl',
      'transition-all duration-200'
    )}>
      {/* Left */}
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden h-9 w-9 rounded-xl"
          onClick={toggleSidebar}
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        {searchOpen ? (
          <div className="flex items-center gap-2 animate-fade-in-left">
            <div className="relative flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                type="text"
                placeholder="Search anything…"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className={cn(
                  'h-9 w-[220px] md:w-[300px] rounded-xl border border-border/60 bg-muted/50',
                  'pl-9 pr-4 text-sm outline-none',
                  'focus:border-primary/60 focus:ring-2 focus:ring-primary/20',
                  'placeholder:text-muted-foreground transition-all'
                )}
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-xl"
              onClick={() => { setSearchOpen(false); setSearchValue('') }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="min-w-0 animate-fade-in">
            {title && (
              <h1 className="truncate text-sm font-semibold leading-tight md:text-base">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="hidden truncate text-xs text-muted-foreground md:block">
                {subtitle}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        {!searchOpen && (
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:flex h-9 w-9 rounded-xl"
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </Button>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-xl"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>

        <NotificationDropdown />

        {/* User Avatar Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="relative h-9 w-9 rounded-xl p-0 ml-1"
              aria-label="User menu"
            >
              <Avatar className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl">
                <AvatarFallback
                  className={cn(
                    'rounded-xl text-xs font-bold text-white bg-gradient-to-br',
                    gradient
                  )}
                >
                  {user ? getInitials(user.firstName, user.lastName) : 'U'}
                </AvatarFallback>
              </Avatar>
              {/* Online indicator */}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-success" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent className="w-60 rounded-2xl p-1.5 shadow-lg" align="end" forceMount>
            {/* User info header */}
            <div className={cn(
              'mb-1 rounded-xl bg-gradient-to-r p-3',
              gradient,
            )}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-sm font-bold text-white">
                  {user ? getInitials(user.firstName, user.lastName) : 'U'}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {user ? `${user.firstName} ${user.lastName}` : 'User'}
                  </p>
                  <p className="truncate text-xs text-white/70">{user?.email}</p>
                </div>
              </div>
            </div>

            <DropdownMenuSeparator className="my-1" />

            <DropdownMenuItem
              className="cursor-pointer rounded-xl gap-2.5 py-2"
              onClick={() => navigate('/profile')}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                <User className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="text-sm">Profile</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              className="cursor-pointer rounded-xl gap-2.5 py-2"
              onClick={() => navigate('/settings')}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
                <Settings className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <span className="text-sm">Settings</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1" />

            <DropdownMenuItem
              className="cursor-pointer rounded-xl gap-2.5 py-2 text-danger focus:text-danger focus:bg-danger/10"
              onClick={handleLogout}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-danger/10">
                <LogOut className="h-3.5 w-3.5 text-danger" />
              </div>
              <span className="text-sm">Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
