import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants'
import { FileQuestion, Home, ArrowLeft, Search } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12 bg-background">
      <div className="text-center max-w-md animate-in-up">
        <div className="relative mx-auto mb-6 w-fit">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl icon-gradient-teal shadow-lg">
            <FileQuestion className="h-10 w-10 text-white" />
          </div>
          <div className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-muted border-2 border-background">
            <Search className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>

        <p className="text-8xl font-black text-foreground/8 select-none tracking-tighter">404</p>
        <h1 className="text-2xl font-bold -mt-6 mb-2">Page Not Found</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          The page you're looking for doesn't exist or may have been moved. Double-check the URL or head back home.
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
