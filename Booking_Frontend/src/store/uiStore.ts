import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'light' | 'dark' | 'system'
export type SidebarPosition = 'left' | 'right'

interface UIStore {
  // Sidebar
  sidebarOpen: boolean
  sidebarCollapsed: boolean
  sidebarPosition: SidebarPosition

  // Theme
  theme: Theme

  // Loading states
  globalLoading: boolean
  loadingMessage: string | null

  // Actions
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebarCollapse: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setSidebarPosition: (position: SidebarPosition) => void

  setTheme: (theme: Theme) => void
  toggleTheme: () => void

  setGlobalLoading: (loading: boolean, message?: string) => void
}

const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const useUIStore = create<UIStore>()(
  persist(
    (set, get) => ({
      // Initial state
      sidebarOpen: true,
      sidebarCollapsed: false,
      sidebarPosition: 'left',

      theme: 'system',

      globalLoading: false,
      loadingMessage: null,

      // Sidebar actions
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      toggleSidebarCollapse: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      setSidebarPosition: (position) => set({ sidebarPosition: position }),

      // Theme actions
      setTheme: (theme) => set({ theme }),

      toggleTheme: () => {
        const currentTheme = get().theme
        const resolvedTheme = currentTheme === 'system' ? getSystemTheme() : currentTheme
        const newTheme =
          currentTheme === 'light'
            ? 'dark'
            : currentTheme === 'dark'
            ? 'light'
            : resolvedTheme === 'dark'
            ? 'light'
            : 'dark'
        set({ theme: newTheme })
      },

      // Loading actions
      setGlobalLoading: (loading, message) =>
        set({ globalLoading: loading, loadingMessage: message || null }),
    }),
    {
      name: 'clinicflow_ui',
      partialize: (state) => ({
        sidebarOpen: state.sidebarOpen,
        sidebarCollapsed: state.sidebarCollapsed,
        sidebarPosition: state.sidebarPosition,
        theme: state.theme,
      }),
    }
  )
)

// Helper function to get the actual theme considering system preference
export function getResolvedTheme(): 'light' | 'dark' {
  const theme = useUIStore.getState().theme
  if (theme === 'system') {
    return getSystemTheme()
  }
  return theme
}

// Apply theme to document
export function applyTheme(): void {
  const resolvedTheme = getResolvedTheme()
  const root = document.documentElement

  if (resolvedTheme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}