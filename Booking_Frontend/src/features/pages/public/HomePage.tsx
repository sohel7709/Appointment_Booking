import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants'
import { Calendar, Clock, Shield, Star, ArrowRight, User, Stethoscope, Users, Building2, Settings } from 'lucide-react'

const portalLinks = [
  {
    icon: User,
    title: 'Login Portal',
    description: 'Sign in to access your dashboard',
    path: ROUTES.LOGIN,
    color: 'bg-blue-500',
  },
  {
    icon: User,
    title: 'Patient Portal',
    description: 'Book and manage appointments',
    path: ROUTES.PATIENT_DASHBOARD,
    color: 'bg-green-500',
  },
  {
    icon: Stethoscope,
    title: 'Doctor Portal',
    description: 'Manage schedules and patients',
    path: ROUTES.DOCTOR_DASHBOARD,
    color: 'bg-purple-500',
  },
  {
    icon: Users,
    title: 'Receptionist Portal',
    description: 'Manage appointments & patients',
    path: ROUTES.RECEPTIONIST_DASHBOARD,
    color: 'bg-orange-500',
  },
  {
    icon: Building2,
    title: 'Clinic Admin Portal',
    description: 'Manage staff & services',
    path: ROUTES.CLINIC_ADMIN_DASHBOARD,
    color: 'bg-teal-500',
  },
  {
    icon: Settings,
    title: 'Super Admin Portal',
    description: 'Manage all clinics',
    path: ROUTES.SUPER_ADMIN_DASHBOARD,
    color: 'bg-red-500',
  },
]

const features = [
  {
    icon: Calendar,
    title: 'Easy Booking',
    description: 'Book appointments with just a few clicks. No phone calls needed.',
  },
  {
    icon: Clock,
    title: '24/7 Availability',
    description: 'Book anytime, anywhere. Our system is always available.',
  },
  {
    icon: Shield,
    title: 'Secure & Private',
    description: 'Your data is protected with industry-leading security.',
  },
]

const testimonials = [
  {
    name: 'Sarah Johnson',
    role: 'Patient',
    content: 'ClinicFlow made booking my dental appointments so easy. I love the convenience!',
    rating: 5,
  },
  {
    name: 'Dr. Michael Chen',
    role: 'Dentist',
    content: 'As a doctor, this platform has helped me manage my schedule efficiently.',
    rating: 5,
  },
  {
    name: 'Emily Davis',
    role: 'Patient',
    content: 'The best clinic management system I have ever used. Highly recommended!',
    rating: 5,
  },
]

const stats = [
  { value: '50k+', label: 'Appointments booked' },
  { value: '120+', label: 'Partner clinics' },
  { value: '4.9/5', label: 'Average rating' },
  { value: '<60s', label: 'To book a slot' },
]

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 md:py-32">
        {/* Decorative gradient blobs */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute right-10 top-40 h-64 w-64 rounded-full bg-accent/40 blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-background" />
        </div>
        <div className="container">
          <div className="mx-auto max-w-3xl text-center animate-in-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
              <Star className="h-3.5 w-3.5 fill-primary" />
              Trusted by 120+ dental clinics
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight md:text-6xl">
              Your Smile Starts{' '}
              <span className="text-brand-gradient">Here</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground md:text-xl">
              Book dental appointments in under a minute. Modern healthcare
              management built for patients and clinics alike.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center">
              <Link to={ROUTES.BOOK_APPOINTMENT}>
                <Button size="lg" className="w-full sm:w-auto">
                  Book Appointment
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link to={ROUTES.DOCTORS}>
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Meet Our Doctors
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border bg-card/60 p-5 text-center shadow-sm backdrop-blur"
              >
                <p className="text-2xl font-bold text-brand-gradient md:text-3xl">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground md:text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">Why Choose ClinicFlow</h2>
            <p className="mt-4 text-muted-foreground">
              We make dental care accessible and convenient for everyone
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group flex flex-col items-start rounded-2xl border bg-card p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gradient text-primary-foreground shadow-brand transition-transform group-hover:scale-110">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="bg-muted/50 py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">What Our Users Say</h2>
            <p className="mt-4 text-muted-foreground">
              Join thousands of satisfied patients and doctors
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {testimonials.map((testimonial) => (
              <div
                key={testimonial.name}
                className="rounded-lg border bg-background p-6"
              >
                <div className="flex gap-1">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-warning text-warning" />
                  ))}
                </div>
                <p className="mt-4 text-muted-foreground">"{testimonial.content}"</p>
                <div className="mt-4">
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Portal Access Section */}
      <section className="py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">Portal Access</h2>
            <p className="mt-4 text-muted-foreground">
              Choose your portal to login or manage your dashboard
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {portalLinks.map((portal) => (
              <Link
                key={portal.title}
                to={portal.path}
                className="group flex items-center gap-4 rounded-lg border bg-card p-6 transition-colors hover:bg-accent"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${portal.color} text-white`}>
                  <portal.icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold">{portal.title}</h3>
                  <p className="text-sm text-muted-foreground">{portal.description}</p>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container">
          <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-8 text-primary-foreground shadow-brand md:p-14">
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="relative mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold md:text-4xl">Ready to Get Started?</h2>
              <p className="mt-4 text-primary-foreground/85">
                Book your first appointment today and experience the future of dental care.
              </p>
              <div className="mt-8">
                <Link to={ROUTES.REGISTER}>
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full sm:w-auto"
                  >
                    Create Free Account
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}