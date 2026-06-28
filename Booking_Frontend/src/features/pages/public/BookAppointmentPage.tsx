import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants'

export default function BookAppointmentPage() {
  return (
    <div className="container py-12">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold">Book an Appointment</h1>
        <p className="mt-4 text-muted-foreground">
          Schedule your dental appointment with ease. Our platform makes booking simple and convenient.
        </p>
        <div className="mt-8">
          <Link to={ROUTES.REGISTER}>
            <Button size="lg">Create Account to Book</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}