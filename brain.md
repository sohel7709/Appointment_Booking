# ClinicFlow — Project Brain

> Single source of truth for understanding the entire Booking SaaS project.  
> Read this first. Everything you need to navigate, extend, or debug is here.

---

## 1. What Is This Project?

**ClinicFlow** is a multi-tenant healthcare appointment booking SaaS platform. Each "tenant" is a **clinic**. The platform lets clinics manage their staff, doctors, patients, services, appointments, and schedules — all from a single hosted product.

- Patients can book appointments online via a public, no-login-required page at `/{clinicSlug}`.
- Clinic staff manage everything through a role-based internal dashboard.
- A super admin runs the whole platform: onboards clinics, manages subscriptions, monitors all activity.

**Product name in UI:** ClinicFlow  
**Backend artifact name:** Dental-Clinic-SaaS  

---

## 2. Repository Layout

```
Booking SAAS/
├── Booking-SaaS/          ← Java/Spring Boot backend
└── Booking_Frontend/      ← React/TypeScript frontend
```

---

## 3. Tech Stack

### Frontend (`Booking_Frontend/`)

| Concern | Technology |
|---|---|
| Framework | React 18 + TypeScript 5 |
| Build | Vite 5 |
| Routing | React Router DOM v6 |
| Server state | TanStack React Query v5 |
| Client state | Zustand v4 (persisted with localStorage) |
| HTTP client | Axios (singleton `ApiClient`) |
| UI primitives | Radix UI (Avatar, Dialog, Dropdown, Select, Tabs, Tooltip…) |
| Styling | Tailwind CSS v3 + custom design tokens |
| Forms | React Hook Form + Zod validation |
| Notifications | Sonner toasts |
| Icons | Lucide React |
| Date utilities | date-fns |
| Linting / formatting | ESLint + Prettier + Husky pre-commit |

**Dev server:** `npm run dev` → `http://localhost:5173`  
**Build:** `npm run build` (TypeScript compile + Vite bundle)

### Backend (`Booking-SaaS/`)

| Concern | Technology |
|---|---|
| Framework | Spring Boot 3.4 (Java 17) |
| Security | Spring Security + JWT (JJWT 0.12.5) |
| Database | MongoDB (Atlas in production, Embedded Flapdoodle in `dev` profile) |
| ORM layer | Spring Data MongoDB |
| Mapping | MapStruct 1.6 + Lombok |
| Validation | Jakarta Bean Validation |
| API docs | SpringDoc / OpenAPI 3 (Swagger UI at `/swagger-ui.html`) |
| Real-time | Spring WebSocket (STOMP) |
| Async | Spring `@Async` + custom thread pool |
| Build | Maven (`./mvnw`) |

**Backend port:** `8080`  
**MongoDB database name:** `booking_saas`  
**API base URL (local):** `http://localhost:8080`

---

## 4. Architecture — How the Pieces Fit

```
Browser (React SPA)
    │
    │  REST + JWT
    ▼
Spring Boot API (port 8080)
    │
    ├── MongoDB Atlas (collections per module)
    │
    ├── WebSocket (real-time notifications)
    │
    └── LeminAi WhatsApp API (external — appointment notifications)
```

**Multi-tenancy model:** Every entity that belongs to a clinic stores a `clinicId` field. All service-layer queries are **always** filtered by `clinicId`. The `ClinicContext` security helper extracts the current user's `clinicId` from the JWT so controllers don't have to pass it manually.

---

## 5. Roles & Permissions

Five roles exist across the system:

| Role | Backend Enum | Frontend String | Scope |
|---|---|---|---|
| Super Admin | `SUPER_ADMIN` | `super_admin` | Full platform — manages all clinics, subscriptions, users |
| Clinic Admin | `CLINIC_ADMIN` | `clinic_admin` | Full access within their clinic |
| Doctor | `DOCTOR` | `doctor` | Own schedule, availability, patients, appointments |
| Receptionist | `RECEPTIONIST` | `receptionist` | Patient and appointment management within clinic |
| Patient | *(no backend role)* | `patient` | Self-service via public booking or patient dashboard |

### Frontend Permission Matrix

```
patient       → view_appointments, create_appointment, cancel_own_appointment, view/update own profile
doctor        → view_appointments, view_patients, update_appointment_status, view own profile/schedule
receptionist  → view/create/cancel/update appointments, view patients/doctors, manage schedule
clinic_admin  → manage_clinic, all appointment/patient/doctor/receptionist operations, view reports, manage settings
super_admin   → manage_platform, all clinics/users, subscriptions
```

Route access is enforced by two React wrappers:
- `RoleBasedRoute` — checks `user.role` against `allowedRoles[]`
- `PermissionRoute` — checks `ROLE_PERMISSIONS[role]` includes `requiredPermission`

---

## 6. Frontend Structure Deep Dive

```
src/
├── App.tsx                     ← Root component (providers + router)
├── main.tsx                    ← React DOM entry
├── app/
│   ├── layouts/
│   │   ├── DashboardLayout.tsx ← Sidebar + Topbar shell for authenticated pages
│   │   └── PublicLayout.tsx    ← Navbar + Footer shell for public pages
│   ├── providers/              ← QueryClient, Toaster, ThemeProvider wrappers
│   └── router/
│       ├── index.tsx           ← All route definitions (createBrowserRouter)
│       ├── RouteGuards.tsx     ← PublicRoute, ProtectedRoute, RoleBasedRoute
│       └── PermissionRoute.tsx ← Permission-level guard
│
├── features/
│   ├── pages/
│   │   ├── auth/               ← Login, Register, ForgotPassword, Forbidden, 500
│   │   ├── public/             ← Home→Login redirect, About, Services, Doctors, Contact
│   │   │   └── components/booking/ ← ClinicBookingPage sub-components
│   │   ├── patient/            ← PatientDashboard
│   │   ├── doctor/             ← DoctorDashboard, DoctorAppointmentsPage
│   │   ├── receptionist/       ← ReceptionistDashboard, Patients, Appointments, CreatePatient, CreateAppointment
│   │   ├── clinic-admin/       ← ClinicAdminDashboard, Staff CRUD, Services CRUD, Settings, AuditLogs
│   │   ├── super-admin/        ← SuperAdminDashboard, Clinics CRUD, AdminUsers, AuditLogs, SubscriptionPlans, SystemSettings, Profile
│   │   ├── availability/       ← AvailabilityListPage, AvailabilityDetailPage
│   │   └── calendar/           ← CalendarPage (Day/Week/Month)
│   └── components/
│       └── RecentActivityWidget.tsx
│
├── components/
│   ├── ui/                     ← Radix-based primitives (Button, Card, Dialog, Input, Select, Table, Tabs…)
│   ├── navigation/             ← Sidebar, Topbar, Navbar, Footer, Breadcrumbs, NotificationDropdown
│   ├── data-display/           ← DataTable, SearchBar, FilterDropdown, StatusBadge, PlanBadge, InfoCard
│   ├── feedback/               ← Loader, Skeleton, EmptyState, ErrorState, SuccessState, ConfirmDialog
│   ├── forms/                  ← TextInput, SelectInput, PhoneInput, DatePicker, Textarea, FormWrapper
│   └── availability/           ← WeeklyScheduleEditor, DayScheduleCard, SessionForm
│
├── services/
│   ├── api/
│   │   ├── client.ts           ← ApiClient singleton (Axios + auto token refresh), publicApiClient, API_ENDPOINTS
│   │   └── index.ts
│   └── queries/                ← TanStack Query hooks (one file per domain)
│       ├── useAuth.ts
│       ├── useAppointments.ts
│       ├── useAvailability.ts
│       ├── useBooking.ts       ← Public booking flow (no auth)
│       ├── useClinics.ts
│       ├── useDashboard.ts
│       ├── useDoctors.ts
│       ├── usePatients.ts
│       ├── useServices.ts
│       ├── useSettings.ts
│       ├── useStaff.ts
│       ├── useSubscriptions.ts
│       ├── useAdminUsers.ts
│       ├── useAuditLogs.ts
│       └── useClinicAuditLogs.ts
│
├── store/                      ← Zustand stores (persisted where needed)
│   ├── authStore.ts            ← user, token, refreshToken, login/logout actions
│   ├── uiStore.ts              ← sidebarCollapsed, sidebarOpen, theme
│   ├── adminStore.ts
│   ├── availabilityStore.ts
│   ├── clinicStore.ts
│   ├── dashboardStore.ts
│   └── index.ts
│
├── types/                      ← TypeScript interfaces (one file per domain)
│   ├── user.ts                 ← User, Doctor, Patient, StaffMember, AuthState, UserRole…
│   ├── appointment.ts
│   ├── availability.ts
│   ├── booking.ts
│   ├── clinic.ts
│   ├── service.ts
│   ├── patient.ts
│   ├── subscription.ts
│   ├── dashboard.ts
│   ├── audit.ts
│   └── api.ts
│
├── constants/
│   ├── routes.ts               ← ROUTES object, PUBLIC_ROUTES, ROLE_ROUTES
│   ├── roles.ts                ← ROLES, ROLE_LABELS, ROLE_PERMISSIONS, Permission type
│   └── queryKeys.ts            ← TanStack Query cache key constants
│
├── utils/
│   ├── helpers.ts              ← cn() class merger, general utilities
│   ├── date.ts
│   ├── currency.ts
│   ├── validators.ts
│   ├── permissions.ts
│   └── storage.ts
│
└── styles/
    └── globals.css             ← CSS variables (design tokens), Tailwind base
```

### Key Frontend Patterns

- **Auth persistence:** `authStore` is persisted to `localStorage` under key `clinicflow_auth`. On rehydration, `role` is normalized to lowercase.
- **Token refresh:** `ApiClient` intercepts 401s, calls `/auth/refresh`, retries queued requests. On refresh failure, calls `authStore.logout()`.
- **Public booking:** Uses a separate `publicApiClient` (no auth header) to avoid leaking tokens to public endpoints.
- **Routing redirect:** Root `/` redirects to `/login`. After login, user is sent to their role-specific dashboard.
- **Mobile:** Sidebar collapses to a slide-over + bottom tab bar on mobile.

---

## 7. All Routes

### Public (no auth)

| Path | Page |
|---|---|
| `/login` | LoginPage |
| `/register` | RegisterPage |
| `/forgot-password` | ForgotPasswordPage |
| `/about` | AboutPage |
| `/services` | ServicesPage |
| `/doctors` | DoctorsPage |
| `/contact` | ContactPage |
| `/book-appointment` | BookAppointmentPage |
| `/:clinicSlug` | ClinicBookingPage (tenant public booking) |
| `/:clinicSlug/success` | BookingSuccessPage |

### Patient (`/patient/*`)

| Path | Page |
|---|---|
| `/patient/dashboard` | PatientDashboard |

### Doctor (`/doctor/*`)

| Path | Page |
|---|---|
| `/doctor/dashboard` | DoctorDashboard |
| `/doctor/appointments` | DoctorAppointmentsPage |

### Receptionist (`/receptionist/*`)

| Path | Page |
|---|---|
| `/receptionist/dashboard` | ReceptionistDashboard |

### Shared (doctor + receptionist + clinic_admin)

| Path | Page |
|---|---|
| `/appointments` | AppointmentListPage |
| `/appointments/:id` | AppointmentDetailPage |
| `/appointments/create` | CreateAppointmentPage |
| `/patients` | PatientListPage |
| `/patients/:id` | PatientProfilePage |
| `/patients/create` | CreatePatientPage |
| `/patients/edit/:id` | CreatePatientPage (edit mode) |
| `/calendar` | CalendarPage |
| `/availability` | AvailabilityListPage |
| `/availability/:doctorId` | AvailabilityDetailPage |

### Clinic Admin (`/admin/*` + `/settings/*` + `/staff/*`)

| Path | Page |
|---|---|
| `/admin/dashboard` | ClinicAdminDashboard |
| `/staff` | StaffListPage |
| `/staff/create` | CreateStaffPage |
| `/staff/edit/:id` | EditStaffPage |
| `/admin/services` | ServiceListPage |
| `/admin/services/create` | CreateServicePage |
| `/admin/services/edit/:id` | EditServicePage |
| `/settings` | ClinicSettingsPage |
| `/settings/audit-logs` | ClinicAuditLogsPage |

### Super Admin (`/platform/*` + `/admin/*`)

| Path | Page |
|---|---|
| `/platform/dashboard` | SuperAdminDashboard |
| `/admin/clinics` | ClinicsListPage |
| `/admin/clinics/create` | CreateClinicPage |
| `/admin/clinics/edit/:id` | EditClinicPage |
| `/admin/clinics/:id` | ClinicDetailPage |
| `/admin/clinics/:clinicId/admin/create` | CreateClinicAdminPage |
| `/admin/users` | AdminUsersPage |
| `/admin/audit-logs` | AuditLogsPage |
| `/admin/settings` | SystemSettingsPage |
| `/admin/subscriptions/plans` | SubscriptionPlansPage |
| `/admin/subscriptions/plans/create` | SubscriptionPlanFormPage |
| `/admin/subscriptions/plans/edit/:id` | SubscriptionPlanFormPage |
| `/admin/subscriptions/clinics` | ClinicSubscriptionsPage |

### All Authenticated Roles

| Path | Page |
|---|---|
| `/profile` | ProfilePage |
| `/403` | ForbiddenPage |
| `/404` | NotFoundPage |
| `/500` | InternalServerErrorPage |

---

## 8. Backend Structure Deep Dive

```
src/main/java/com/Booking/
│
├── BookingSaaSApplication.java          ← Main entry point
│
├── common/
│   ├── audit/Auditable.java            ← Base class (createdAt, updatedAt, deleted, createdBy)
│   ├── config/
│   │   ├── SecurityConfig.java         ← JWT filter chain, CORS, public endpoints whitelist
│   │   ├── WebConfig.java              ← CORS configuration
│   │   ├── OpenApiConfig.java          ← Swagger groups / security scheme
│   │   └── AsyncConfig.java            ← Thread pool for @Async tasks
│   ├── dto/PaginatedResponse.java      ← Generic paginated wrapper
│   ├── enums/
│   │   ├── Role.java                   ← SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, RECEPTIONIST
│   │   ├── AppointmentStatus.java      ← PENDING, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW
│   │   ├── AppointmentType.java        ← ONLINE_BOOKING, WALK_IN, PHONE_BOOKING
│   │   ├── ClinicStatus.java           ← ACTIVE, INACTIVE, SUSPENDED
│   │   ├── BillingCycle.java
│   │   ├── InvoiceStatus.java
│   │   ├── Gender.java
│   │   ├── WhatsAppNotificationType.java
│   │   └── WhatsAppDeliveryStatus.java
│   ├── exception/                      ← GlobalExceptionHandler, typed exceptions
│   ├── ratelimit/
│   │   └── PublicBookingRateLimitFilter.java ← 60 req/min per IP on public endpoints
│   ├── response/ApiResponse.java       ← { success, message, data, errors, timestamp }
│   └── validation/StaffRole.java       ← Custom @StaffRole annotation
│
├── security/
│   ├── filter/JwtAuthenticationFilter.java
│   ├── jwt/JwtService.java            ← Token generation, parsing, validation
│   ├── model/SecurityUser.java
│   ├── service/CustomUserDetailsService.java
│   ├── ClinicContext.java              ← Extracts clinicId from SecurityContext
│   └── SecurityUtils.java
│
├── config/websocket/
│   ├── WebSocketConfig.java            ← STOMP over WebSocket
│   └── WebSocketService.java           ← Push notifications to connected clients
│
├── dev/
│   ├── DevDataLoader.java              ← Seeds dev data (clinics, users, services…)
│   ├── DevLauncher.java
│   └── EmbeddedMongoConfig.java       ← Local dev: embedded MongoDB
│
└── module/                             ← Feature modules (one per domain)
    ├── auth/                           ← Login, Register, Refresh, Logout, ChangePassword
    ├── admin/                          ← SuperAdmin: dashboard, users, audit logs, onboarding, system health
    ├── clinic/                         ← Clinic CRUD + dashboard + admin mgmt
    ├── user/                           ← Staff (doctors/receptionists) CRUD
    ├── patient/                        ← Patient CRUD (clinic-scoped)
    ├── appointment/                    ← Appointment lifecycle
    ├── availability/                   ← Doctor schedules, slots, leaves, holidays
    ├── service/                        ← Clinic services (treatments offered)
    ├── settings/                       ← Per-clinic settings document
    ├── subscription/                   ← Subscription plans + clinic subscription management
    ├── invoice/                        ← Invoice generation and tracking
    ├── treatment/                      ← Treatment records per appointment
    ├── notification/                   ← In-app notification feed
    ├── dashboard/                      ← Role-aware dashboard metrics
    ├── publicbooking/                  ← Unauthenticated patient booking flow
    └── whatsapp/                       ← WhatsApp notification engine (LeminAi)
```

### Module Pattern (consistent across all modules)

Each module follows: `controller → service → repository → entity`, with `dto` and `mapper` layers.

```
module/appointment/
├── controller/
│   ├── AppointmentController.java        ← /appointments/* (auth required)
│   └── AppointmentContextController.java ← /appointments/context/* (clinic-scoped)
├── dto/
│   ├── AppointmentRequest.java
│   ├── AppointmentResponse.java
│   ├── RescheduleRequest.java
│   └── CompleteAppointmentRequest.java
├── entity/Appointment.java
├── mapper/AppointmentMapper.java         ← MapStruct
├── repository/AppointmentRepository.java
└── service/AppointmentService.java
```

---

## 9. MongoDB Collections

| Collection | Module | Key Fields |
|---|---|---|
| `clinics` | clinic | id, name, slug (unique), status, subscriptionPlan, whatsappQuota |
| `users` | user/auth | id, email, role, clinicId, deleted |
| `patients` | patient | id, clinicId, name, mobile, email, gender, dob |
| `appointments` | appointment | id, clinicId, patientId, doctorId, serviceId, date, startTime, status |
| `doctor_availability` | availability | id, clinicId, doctorId, weeklySchedule, slotDuration |
| `clinic_holidays` | availability | id, clinicId, date, reason |
| `doctor_leaves` | availability | id, clinicId, doctorId, fromDate, toDate |
| `services` | service | id, clinicId, name, duration, price |
| `clinic_settings` | settings | id, clinicId, bookingWindow, reminderEnabled… |
| `subscription_plans` | subscription | id, name, price, billingCycle, features |
| `audit_logs` | admin | id, clinicId, userId, action, entity, timestamp |
| `notifications` | notification | id, userId, clinicId, message, read |
| `invoices` | invoice | id, clinicId, appointmentId, amount, status |
| `treatments` | treatment | id, clinicId, appointmentId, notes, medicines |
| `whatsapp_notification_log` | whatsapp | id, clinicId, patientPhone, type, status |
| `whatsapp_quota_usage` | whatsapp | id, clinicId, month, count |
| `clinic_notification_settings` | whatsapp | id, clinicId, enabledTypes[], optInEnabled |

---

## 10. API Endpoint Catalog

### Authentication (`/auth/*` — public)

| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | Login → returns accessToken + refreshToken |
| POST | `/auth/register` | Create user (protected in practice — called by admins) |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Invalidate token |
| POST | `/auth/change-password` | Change own password |

**Auth response shape:**
```json
{ "accessToken": "...", "refreshToken": "...", "tokenType": "Bearer",
  "expiresIn": 86400, "userId": "...", "email": "...", "role": "clinic_admin",
  "clinicId": "...", "fullName": "John Doe" }
```

### Public Booking (`/public/*` — no auth, rate-limited 60 req/min/IP)

| Method | Path | Description |
|---|---|---|
| GET | `/public/clinics/:slug` | Clinic info by URL slug |
| GET | `/public/clinics/:slug/slots` | Available time slots |
| GET | `/public/clinics/:slug/services` | Services offered |
| GET | `/public/doctors/:doctorId/slots` | Doctor's available slots |
| POST | `/public/appointments` | Book an appointment (creates patient record if new) |

### Appointments (`/appointments/*`)

| Method | Path | Roles |
|---|---|---|
| GET | `/appointments` | CLINIC_ADMIN, DOCTOR, RECEPTIONIST |
| POST | `/appointments` | RECEPTIONIST, CLINIC_ADMIN |
| GET | `/appointments/:id` | All staff |
| POST | `/appointments/:id/confirm` | RECEPTIONIST, CLINIC_ADMIN |
| POST | `/appointments/:id/reschedule` | RECEPTIONIST, CLINIC_ADMIN |
| POST | `/appointments/:id/cancel` | All staff |
| POST | `/appointments/:id/complete` | DOCTOR |
| POST | `/appointments/:id/no-show` | RECEPTIONIST, CLINIC_ADMIN |

### Availability (`/availability/*`)

| Method | Path | Description |
|---|---|---|
| GET/PUT | `/availability/context/schedule` | Weekly schedule for current doctor |
| GET | `/availability/context/slots` | Available slots (date filter) |
| GET/POST | `/availability/context/leaves` | Doctor leave requests |
| GET | `/availability/context/leaves/conflicts` | Conflicts with appointments |
| GET/POST | `/availability/context/holidays` | Clinic holidays |
| GET | `/availability/schedule` | Schedule by doctorId (for admin) |

### Patients (`/patients/*`)

| Method | Path |
|---|---|
| GET | `/patients` |
| POST | `/patients` |
| GET | `/patients/:id` |
| PUT | `/patients/:id` |
| DELETE | `/patients/:id` |

### Staff (`/staff/*`)

| Method | Path | Roles |
|---|---|---|
| GET | `/staff` | CLINIC_ADMIN |
| POST | `/staff` | CLINIC_ADMIN |
| GET | `/staff/:id` | CLINIC_ADMIN |
| PUT | `/staff/:id` | CLINIC_ADMIN |
| DELETE | `/staff/:id` | CLINIC_ADMIN |

### Services (`/services/*`)

| Method | Path |
|---|---|
| GET | `/services/context` |
| POST | `/services/context` |
| PUT | `/services/:id` |
| DELETE | `/services/:id` |

### Clinics (Super Admin — `/clinics/*` + `/admin/clinics/*`)

| Method | Path |
|---|---|
| POST | `/admin/clinics/onboard` — atomic clinic + admin creation |
| GET | `/clinics` |
| POST | `/clinics` |
| GET | `/clinics/:id` |
| PUT | `/clinics/:id` |
| DELETE | `/clinics/:id` |
| GET | `/clinics/:id/stats` |

### Subscription Plans (`/admin/subscription-plans/*`)

| Method | Path |
|---|---|
| GET | `/admin/subscription-plans` |
| POST | `/admin/subscription-plans` |
| PUT | `/admin/subscription-plans/:id` |
| POST | `/admin/subscription-plans/:id/toggle` |

### Clinic Subscriptions

| Method | Path |
|---|---|
| GET | `/admin/clinics/:clinicId/subscription` |
| POST | `/admin/clinics/:clinicId/subscription/assign` |
| POST | `/admin/clinics/:clinicId/subscription/extend-trial` |
| POST | `/admin/clinics/:clinicId/subscription/cancel` |

### Audit Logs

| Path | Roles |
|---|---|
| `/admin/audit-logs` | SUPER_ADMIN (platform-wide) |
| `/clinic-admin/audit-logs` | CLINIC_ADMIN (tenant-isolated) |

### Notifications & Dashboard

| Path | Description |
|---|---|
| `/notifications` | User's notification feed |
| `/notifications/:id/read` | Mark as read |
| `/dashboard` | Role-aware metrics |
| `/profile` | Current user profile |
| `/profile/change-password` | Password change |
| `/settings` | Clinic settings (CLINIC_ADMIN) |

---

## 11. Appointment Lifecycle

```
Public Booking (patient)
    ↓
PENDING  →  CONFIRMED  →  COMPLETED
              ↓                ↓ (followUpDays set → WhatsApp follow-up scheduled)
           CANCELLED
              ↓
           NO_SHOW
```

Appointment has:
- `bookingReference` — unique human-readable ref: `APT-YYYYMMDD-LAST6ID`
- `appointmentType` — `ONLINE_BOOKING`, `WALK_IN`, `PHONE_BOOKING`
- `diagnosis`, `treatment`, `followUpDays` — filled on `COMPLETED`
- `cancellationReason` — filled on `CANCELLED`

---

## 12. Doctor Availability Engine

1. Each doctor has a `DoctorAvailability` document with a **weekly schedule** (Mon–Sun), each day having one or more **sessions** with a start/end time.
2. A `slotDuration` (minutes) breaks each session into bookable slots.
3. The `SlotService` generates free slots by removing already-booked appointments, doctor leaves, and clinic holidays.
4. The public booking page calls `/public/clinics/:slug/slots` to fetch available slots for a selected date + doctor.

---

## 13. WhatsApp Notification Engine

Provider: **LeminAi** (`https://app.leminai.com`). Falls back to `LoggingWhatsAppProvider` (dev — logs instead of sending).

**Notification types triggered automatically:**
- `BOOKING_CONFIRMATION` — when appointment is confirmed
- `APPOINTMENT_REMINDER` — day before (cron: daily 18:00)
- `FOLLOW_UP` — N days after appointment completion (cron: 09:00 + 18:00)
- `REVIEW_REQUEST` — after visit, with Google Review link
- `CANCELLATION` — on cancel
- `RESCHEDULED` — on reschedule

**Quota:** Each clinic has a monthly WhatsApp message quota (from their subscription plan, default 500). `WhatsAppQuotaService` checks and increments on each send.

**Opt-in:** Patients can opt out. `ClinicNotificationSettings` stores per-type enable/disable flags per clinic.

**Delivery status polling:** LeminAi has no webhook — status is polled every 2 minutes for messages < 48 hours old.

---

## 14. Subscription Plans

Plans are managed by Super Admin. Each plan defines:
- Name (e.g. FREE, STARTER, PROFESSIONAL, ENTERPRISE)
- Price + billing cycle (MONTHLY / ANNUAL)
- Feature flags (max staff, services, WhatsApp quota)

Each clinic gets one active subscription. Super Admin can:
- Assign a plan to a clinic
- Extend a trial period
- Cancel a subscription

---

## 15. Design System (Frontend)

**Font:** Inter  
**Approach:** Tailwind CSS with CSS custom properties for theming (dark mode via `[class]` strategy)

**Custom tokens (CSS variables):**
- `--primary`, `--secondary`, `--background`, `--foreground`, `--card`, `--border`
- `--success`, `--warning`, `--info`, `--destructive`
- `--radius` — base border radius

**Custom utilities:**
- `bg-brand-gradient` — brand gradient background
- `shadow-brand` — branded box shadow

**Animations:** `fade-in`, `fade-in-up`, `scale-in`, `slide-in`, `heartbeat`, `shimmer`, `float`, `bounce-subtle`, `count-up`, `gradient-shift`

**Role color coding in Sidebar:**
| Role | Gradient | Active Color |
|---|---|---|
| patient | violet→purple | `text-violet-600` |
| doctor | emerald→teal | `text-emerald-600` |
| receptionist | amber→orange | `text-amber-600` |
| clinic_admin | sky→blue | `text-sky-600` |
| super_admin | indigo→violet | `text-indigo-600` |

---

## 16. State Management

### Zustand Stores

| Store | Persisted | Contents |
|---|---|---|
| `authStore` | Yes (`clinicflow_auth`) | user, token, refreshToken, isAuthenticated, login(), logout() |
| `uiStore` | Yes | sidebarCollapsed, sidebarOpen, theme |
| `clinicStore` | No | selected clinic, clinic list cache |
| `adminStore` | No | admin dashboard state |
| `availabilityStore` | No | schedule edit state |
| `dashboardStore` | No | dashboard metrics cache |

### TanStack Query

All server data goes through React Query. Query keys are in `src/constants/queryKeys.ts`. Mutations invalidate relevant query caches on success.

---

## 17. Security Notes

- JWT access token expires in **24 hours** (`86400000 ms`).
- Refresh token expires in **7 days** (`604800000 ms`).
- All requests to non-public endpoints require `Authorization: Bearer <token>`.
- The frontend `ApiClient` automatically queues failed requests during a token refresh and retries them.
- Public endpoints (`/auth/*`, `/public/*`, `/booking/*`) skip the auth filter.
- Rate limiting on public booking: 60 requests/minute per IP.
- All clinic-scoped queries in the backend include `clinicId` as a mandatory filter — cross-tenant data leakage is prevented at the service layer.

---

## 18. Development Setup

### Backend

```bash
cd Booking-SaaS
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
# Embedded MongoDB starts automatically in dev profile
# API: http://localhost:8080
# Swagger UI: http://localhost:8080/swagger-ui.html
```

Environment variables (copy `.env.example` → `.env`):
- `MONGODB_URI` — MongoDB Atlas connection string (optional in dev; embedded used by default)
- `LEMINAI_API_KEY` — WhatsApp provider API key

### Frontend

```bash
cd Booking_Frontend
npm install
npm run dev
# Dev server: http://localhost:5173
```

Environment variables (`.env`):
- `VITE_API_URL` — Backend base URL (default: `http://localhost:8080`)

---

## 19. Key Files Quick Reference

| What you want | Where to look |
|---|---|
| All routes | [Booking_Frontend/src/app/router/index.tsx](Booking_Frontend/src/app/router/index.tsx) |
| Route constants | [Booking_Frontend/src/constants/routes.ts](Booking_Frontend/src/constants/routes.ts) |
| Roles & permissions | [Booking_Frontend/src/constants/roles.ts](Booking_Frontend/src/constants/roles.ts) |
| API endpoints (frontend) | [Booking_Frontend/src/services/api/client.ts](Booking_Frontend/src/services/api/client.ts) |
| Auth store | [Booking_Frontend/src/store/authStore.ts](Booking_Frontend/src/store/authStore.ts) |
| Sidebar nav structure | [Booking_Frontend/src/components/navigation/Sidebar.tsx](Booking_Frontend/src/components/navigation/Sidebar.tsx) |
| TypeScript types | [Booking_Frontend/src/types/](Booking_Frontend/src/types/) |
| Backend security config | [Booking-SaaS/src/main/java/com/Booking/common/config/SecurityConfig.java](Booking-SaaS/src/main/java/com/Booking/common/config/SecurityConfig.java) |
| JWT service | [Booking-SaaS/src/main/java/com/Booking/security/jwt/JwtService.java](Booking-SaaS/src/main/java/com/Booking/security/jwt/JwtService.java) |
| Appointment entity | [Booking-SaaS/src/main/java/com/Booking/module/appointment/entity/Appointment.java](Booking-SaaS/src/main/java/com/Booking/module/appointment/entity/Appointment.java) |
| Clinic entity | [Booking-SaaS/src/main/java/com/Booking/module/clinic/entity/Clinic.java](Booking-SaaS/src/main/java/com/Booking/module/clinic/entity/Clinic.java) |
| WhatsApp notifications | [Booking-SaaS/src/main/java/com/Booking/module/whatsapp/service/WhatsAppNotificationService.java](Booking-SaaS/src/main/java/com/Booking/module/whatsapp/service/WhatsAppNotificationService.java) |
| Slot generation | [Booking-SaaS/src/main/java/com/Booking/module/availability/service/SlotService.java](Booking-SaaS/src/main/java/com/Booking/module/availability/service/SlotService.java) |
| App config | [Booking-SaaS/src/main/resources/application.properties](Booking-SaaS/src/main/resources/application.properties) |
| Tailwind design tokens | [Booking_Frontend/tailwind.config.js](Booking_Frontend/tailwind.config.js) |
| Backend API docs (markdown) | [Booking-SaaS/docs/api-docs-for-frontend.md](Booking-SaaS/docs/api-docs-for-frontend.md) |
| Feature docs (frontend) | [Booking_Frontend/docs/](Booking_Frontend/docs/) |

---

## 20. Known TODOs / Open Issues

Backend:
- `UserRepository` missing `countByDeletedFalse()` and `findByDeletedFalse(Pageable)` methods
- `PatientRepository` missing `findByClinicIdAndMobileAndDeletedFalse(clinicId, mobile)`
- Run `./mvnw compile` to verify build after adding above methods

Frontend:
- Patient appointments page (`/patient/appointments`) and patient doctors page (`/patient/doctors`) are listed in the sidebar but pages are not yet implemented
- All core features (appointments, calendar, availability, staff, services, subscriptions) are implemented and functional
