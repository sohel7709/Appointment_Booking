import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants'
import { AlertTriangle, Home, RefreshCw } from 'lucide-react'

export default function InternalServerErrorPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12 bg-background">
      <div className="text-center max-w-md animate-in-up">
        <div className="relative mx-auto mb-6 w-fit">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl icon-gradient-orange shadow-lg">
            <AlertTriangle className="h-10 w-10 text-white" />
          </div>
          <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-warning border-2 border-background flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">!</span>
          </div>
        </div>

        <p className="text-7xl font-black text-foreground/10 select-none">500</p>
        <h1 className="text-2xl font-bold -mt-4 mb-2">Internal Server Error</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Something went wrong on our end. Our team has been notified and is working on a fix. Please try again in a moment.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            className="gap-2 rounded-xl"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
          <Link to={ROUTES.HOME}>
            <Button variant="outline" className="gap-2 rounded-xl">
              <Home className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
