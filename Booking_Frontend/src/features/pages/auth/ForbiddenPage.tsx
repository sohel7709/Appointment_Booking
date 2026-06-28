import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants'
import { ShieldAlert, Home, ArrowLeft } from 'lucide-react'

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12 bg-background">
      <div className="text-center max-w-md animate-in-up">
        <div className="relative mx-auto mb-6 w-fit">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl icon-gradient-red shadow-lg">
            <ShieldAlert className="h-10 w-10 text-white" />
          </div>
          <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-danger text-white text-xs font-bold border-2 border-background">
            !
          </div>
        </div>

        <p className="text-7xl font-black text-foreground/10 select-none">403</p>
        <h1 className="text-2xl font-bold -mt-4 mb-2">Access Forbidden</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          You don't have permission to view this page. Contact your administrator if you believe this is a mistake.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to={ROUTES.HOME}>
            <Button className="gap-2 rounded-xl">
              <Home className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
          <Button
            variant="outline"
            className="gap-2 rounded-xl"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  )
}
