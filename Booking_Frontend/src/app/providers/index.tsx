import { useEffect } from 'react'
import { useUIStore, useAuthStore } from '@/store'
import { TooltipProvider } from '@/components/ui'

interface ProvidersProps {
  children: React.ReactNode
}

export function Providers({ children }: ProvidersProps) {
  const { theme } = useUIStore()
  const { isAuthenticated, user, clearAuth } = useAuthStore()

  console.log('[Providers] mount - isAuthenticated:', isAuthenticated, 'user:', user)

  // On mount, fix any corrupted persisted state:
  // If isAuthenticated is true but user is null/undefined, clear auth.
  useEffect(() => {
    console.log('[Providers] useEffect - isAuthenticated:', isAuthenticated, 'user:', user)
    if (isAuthenticated && !user) {
      console.log('[Providers] corrupted state detected, clearing auth')
      clearAuth()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      if (theme === 'dark') {
        root.classList.add('dark')
      } else if (theme === 'light') {
        root.classList.remove('dark')
      } else {
        if (mediaQuery.matches) {
          root.classList.add('dark')
        } else {
          root.classList.remove('dark')
        }
      }
    }

    applyTheme()
    mediaQuery.addEventListener('change', applyTheme)

    return () => mediaQuery.removeEventListener('change', applyTheme)
  }, [theme])

  return <TooltipProvider>{children}</TooltipProvider>
}