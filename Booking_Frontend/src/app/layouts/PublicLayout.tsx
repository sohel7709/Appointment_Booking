import { Outlet, useLocation } from 'react-router-dom'
import { Navbar, Footer } from '@/components/navigation'
import { ROUTES } from '@/constants'

const authPaths: string[] = [ROUTES.LOGIN, ROUTES.REGISTER, ROUTES.FORGOT_PASSWORD]

export function PublicLayout() {
  const { pathname } = useLocation()
  const isAuthPage = authPaths.includes(pathname)

  console.log('[PublicLayout] rendered, pathname:', pathname, 'isAuthPage:', isAuthPage)

  return (
    <div className="flex min-h-screen flex-col">
      {!isAuthPage && <Navbar />}
      <main className="flex-1">
        <Outlet />
      </main>
      {!isAuthPage && <Footer />}
    </div>
  )
}
