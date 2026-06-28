import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import type { IncomingMessage, ServerResponse } from 'http'

// ─── Mock data ────────────────────────────────────────────────────────────────

const CLINIC = {
  id: 'clinic-001',
  name: 'Divya Dental Clinic',
  slug: 'divya123',
  address: '42 Health Street, Bangalore - 560001',
  phone: '+91 98765 43210',
  email: 'info@divyadental.com',
  logo: null,
  description: 'Quality dental care for the whole family.',
  workingHours: [
    { dayOfWeek: 0, isOpen: false },
    { dayOfWeek: 1, isOpen: true, startTime: '09:00', endTime: '18:00' },
    { dayOfWeek: 2, isOpen: true, startTime: '09:00', endTime: '18:00' },
    { dayOfWeek: 3, isOpen: true, startTime: '09:00', endTime: '18:00' },
    { dayOfWeek: 4, isOpen: true, startTime: '09:00', endTime: '18:00' },
    { dayOfWeek: 5, isOpen: true, startTime: '09:00', endTime: '18:00' },
    { dayOfWeek: 6, isOpen: true, startTime: '09:00', endTime: '14:00' },
  ],
}

const DOCTORS = [
  {
    id: 'doc-001',
    name: 'Dr. Divya Sharma',
    specialist: 'General Dentist',
    image: null,
    bio: 'Experienced in general and cosmetic dentistry.',
    experience: 10,
    services: [],
  },
  {
    id: 'doc-002',
    name: 'Dr. Rajan Mehta',
    specialist: 'Orthodontist',
    image: null,
    bio: 'Specialist in braces and dental alignment.',
    experience: 8,
    services: [],
  },
  {
    id: 'doc-003',
    name: 'Dr. Priya Nair',
    specialist: 'Endodontist',
    image: null,
    bio: 'Root canal and endodontic therapy expert.',
    experience: 6,
    services: [],
  },
]

const SERVICES = [
  { id: 'svc-001', name: 'General Consultation', description: 'Routine dental check-up', duration: 30, price: 500 },
  { id: 'svc-002', name: 'Teeth Cleaning', description: 'Professional scaling and polishing', duration: 45, price: 800 },
  { id: 'svc-003', name: 'Root Canal Treatment', description: 'Full RCT procedure', duration: 60, price: 3500 },
  { id: 'svc-004', name: 'Teeth Whitening', description: 'In-clinic whitening session', duration: 60, price: 2000 },
]

function generateSlots(date: string) {
  const times = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
    '16:00', '16:30',
  ]
  // Deterministically mark some as booked based on date string
  const seed = date.replace(/-/g, '').slice(-2)
  const bookedIndexes = new Set([parseInt(seed) % 14, (parseInt(seed) + 3) % 14])
  return times.map((time, i) => ({
    id: `slot-${date}-${i}`,
    time,
    isAvailable: !bookedIndexes.has(i),
  }))
}

let appointmentCounter = 1000

// ─── Mock request handler ─────────────────────────────────────────────────────

function sendJson(res: ServerResponse, status: number, data: unknown) {
  const body = JSON.stringify({ success: true, data })
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  })
  res.end(body)
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => resolve(body))
  })
}

function mockHandler(req: IncomingMessage, res: ServerResponse): boolean {
  const url = req.url ?? ''
  const method = req.method ?? 'GET'

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    })
    res.end()
    return true
  }

  // GET /booking/clinics/:slug
  const clinicMatch = url.match(/^\/booking\/clinics\/([^/?]+)$/)
  if (clinicMatch && method === 'GET') {
    const slug = clinicMatch[1]
    if (slug === CLINIC.slug) {
      sendJson(res, 200, CLINIC)
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ success: false, message: 'Clinic not found' }))
    }
    return true
  }

  // GET /booking/clinics/:clinicId/doctors
  const doctorsMatch = url.match(/^\/booking\/clinics\/([^/?]+)\/doctors/)
  if (doctorsMatch && method === 'GET') {
    sendJson(res, 200, DOCTORS)
    return true
  }

  // GET /booking/doctors/:doctorId/services
  const servicesMatch = url.match(/^\/booking\/doctors\/([^/?]+)\/services/)
  if (servicesMatch && method === 'GET') {
    sendJson(res, 200, SERVICES)
    return true
  }

  // GET /booking/doctors/:doctorId/slots?date=YYYY-MM-DD
  const slotsMatch = url.match(/^\/booking\/doctors\/([^/?]+)\/slots/)
  if (slotsMatch && method === 'GET') {
    const dateParam = new URL(url, 'http://x').searchParams.get('date') ?? ''
    sendJson(res, 200, generateSlots(dateParam))
    return true
  }

  // POST /booking
  if (url === '/booking' && method === 'POST') {
    readBody(req).then((body) => {
      const payload = JSON.parse(body || '{}')
      const doctor = DOCTORS.find((d) => d.id === payload.doctorId) ?? DOCTORS[0]
      const service = SERVICES.find((s) => s.id === payload.serviceId) ?? SERVICES[0]
      appointmentCounter++
      sendJson(res, 201, {
        id: `booking-${appointmentCounter}`,
        appointmentId: `APT-${appointmentCounter}`,
        clinicName: CLINIC.name,
        doctorName: doctor.name,
        serviceName: service.name,
        date: payload.appointmentDate,
        time: payload.slot,
        patientName: payload.patientName,
        patientMobile: payload.mobile,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      })
    })
    return true
  }

  return false
}

// ─── Vite config ──────────────────────────────────────────────────────────────

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'mock-api',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const url = req.url ?? ''
          if (
            url.startsWith('/booking/') ||
            url === '/booking'
          ) {
            mockHandler(req, res)
          } else {
            next()
          }
        })
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
})
