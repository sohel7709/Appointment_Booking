import { Outlet } from 'react-router-dom'
import { cn } from '@/utils'
import { Sidebar, Topbar } from '@/components/navigation'
import { useUIStore } from '@/store'

interface DashboardLayoutProps {
  title?: string
  subtitle?: string
}

export function DashboardLayout({ title, subtitle }: DashboardLayoutProps) {
  const { sidebarCollapsed } = useUIStore()

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-300 ease-smooth',
          sidebarCollapsed ? 'md:ml-[70px]' : 'md:ml-[240px]'
        )}
      >
        <Topbar title={title} subtitle={subtitle} />

        <main className="flex-1 px-4 py-5 pb-20 md:pb-6 md:px-6 md:py-6 max-w-[1400px] w-full mx-auto">
          <div key={title} className="animate-in-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
