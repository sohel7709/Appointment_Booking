import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PublicLayout, DashboardLayout } from '@/app/layouts'
import {
  PublicRoute,
  RoleBasedRoute,
  ProtectedRoute,
} from '@/app/router/RouteGuards'
import { PermissionRoute } from '@/app/router/PermissionRoute'
import { ROUTES } from '@/constants'
import type { UserRole } from '@/types'

// Public pages
import AboutPage from '@/features/pages/public/AboutPage'
import ServicesPage from '@/features/pages/public/ServicesPage'
import DoctorsPage from '@/features/pages/public/DoctorsPage'
import ContactPage from '@/features/pages/public/ContactPage'
import BookAppointmentPage from '@/features/pages/public/BookAppointmentPage'
import ClinicBookingPage from '@/features/pages/public/ClinicBookingPage'
import BookingSuccessPage from '@/features/pages/public/BookingSuccessPage'

// Auth pages
import LoginPage from '@/features/pages/auth/LoginPage'
import RegisterPage from '@/features/pages/auth/RegisterPage'
import ForgotPasswordPage from '@/features/pages/auth/ForgotPasswordPage'

// Error pages
import NotFoundPage from '@/features/pages/public/NotFoundPage'
import ForbiddenPage from '@/features/pages/auth/ForbiddenPage'
import InternalServerErrorPage from '@/features/pages/auth/InternalServerErrorPage'

// Dashboard pages
import PatientDashboard from '@/features/pages/patient/PatientDashboard'
import DoctorDashboard from '@/features/pages/doctor/DoctorDashboard'
import DoctorAppointmentsPage from '@/features/pages/doctor/DoctorAppointmentsPage'
import ReceptionistDashboard from '@/features/pages/receptionist/ReceptionistDashboard'
import ClinicAdminDashboard from '@/features/pages/clinic-admin/ClinicAdminDashboard'
import SuperAdminDashboard from '@/features/pages/super-admin/SuperAdminDashboard'

// Super Admin - Clinics
import ClinicsListPage from '@/features/pages/super-admin/ClinicsListPage'
import CreateClinicPage from '@/features/pages/super-admin/CreateClinicPage'
import EditClinicPage from '@/features/pages/super-admin/EditClinicPage'
import ClinicDetailPage from '@/features/pages/super-admin/ClinicDetailPage'
import CreateClinicAdminPage from '@/features/pages/super-admin/CreateClinicAdminPage'

// Super Admin - Users, Audit Logs, Settings
import AdminUsersPage from '@/features/pages/super-admin/AdminUsersPage'


import AuditLogsPage from '@/features/pages/super-admin/AuditLogsPage'
import SystemSettingsPage from '@/features/pages/super-admin/SystemSettingsPage'
import ProfilePage from '@/features/pages/super-admin/ProfilePage'
import SubscriptionPlansPage from '@/features/pages/super-admin/SubscriptionPlansPage'
import SubscriptionPlanFormPage from '@/features/pages/super-admin/SubscriptionPlanFormPage'
import ClinicSubscriptionsPage from '@/features/pages/super-admin/ClinicSubscriptionsPage'

// Clinic Admin - Audit Logs
import ClinicAuditLogsPage from '@/features/pages/clinic-admin/ClinicAuditLogsPage'

// Staff
import StaffListPage from '@/features/pages/clinic-admin/StaffListPage'
import CreateStaffPage from '@/features/pages/clinic-admin/CreateStaffPage'
import EditStaffPage from '@/features/pages/clinic-admin/EditStaffPage'
import ClinicSettingsPage from '@/features/pages/clinic-admin/ClinicSettingsPage'

// Services
import ServiceListPage from '@/features/pages/clinic-admin/ServiceListPage'
import CreateServicePage from '@/features/pages/clinic-admin/CreateServicePage'
import EditServicePage from '@/features/pages/clinic-admin/EditServicePage'

// Patients
import PatientListPage from '@/features/pages/receptionist/PatientListPage'
import PatientProfilePage from '@/features/pages/receptionist/PatientProfilePage'
import CreatePatientPage from '@/features/pages/receptionist/CreatePatientPage'

// Appointments
import AppointmentListPage from '@/features/pages/receptionist/AppointmentListPage'
import AppointmentDetailPage from '@/features/pages/receptionist/AppointmentDetailPage'
import CreateAppointmentPage from '@/features/pages/receptionist/CreateAppointmentPage'
import CalendarPage from '@/features/pages/calendar/CalendarPage'
import AvailabilityListPage from '@/features/pages/availability/AvailabilityListPage'
import AvailabilityDetailPage from '@/features/pages/availability/AvailabilityDetailPage'
import PrescriptionsPage from '@/features/pages/prescriptions/PrescriptionsPage'
import PrescriptionViewPage from '@/features/pages/prescription/PrescriptionViewPage'

const router = createBrowserRouter([
  // Public routes
  {
    element: <PublicLayout />,
    children: [
      // Redirect root to login (no public home website)
      {
        path: ROUTES.HOME,
        element: <Navigate to={ROUTES.LOGIN} replace />,
      },
      {
        path: ROUTES.ABOUT,
        element: <AboutPage />,
      },
      {
        path: ROUTES.SERVICES,
        element: <ServicesPage />,
      },
      {
        path: ROUTES.DOCTORS,
        element: <DoctorsPage />,
      },
      {
        path: ROUTES.CONTACT,
        element: <ContactPage />,
      },
      {
        path: ROUTES.BOOK_APPOINTMENT,
        element: <BookAppointmentPage />,
      },
      // Auth routes (public for guests)
      {
        path: ROUTES.LOGIN,
        element: (
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        ),
      },
      {
        path: ROUTES.REGISTER,
        element: (
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        ),
      },
      {
        path: ROUTES.FORGOT_PASSWORD,
        element: (
          <PublicRoute>
            <ForgotPasswordPage />
          </PublicRoute>
        ),
      },
    ],
  },

  // Patient routes
  {
    element: (
      <RoleBasedRoute allowedRoles={['patient' as UserRole]}>
        <PermissionRoute requiredPermission="view_appointments">
          <DashboardLayout title="Patient Dashboard" />
        </PermissionRoute>
      </RoleBasedRoute>
    ),
    children: [
      {
        path: ROUTES.PATIENT_DASHBOARD,
        element: <PatientDashboard />,
      },
    ],
  },


  // Doctor routes
  {
    element: (
      <RoleBasedRoute allowedRoles={['doctor' as UserRole]}>
        <PermissionRoute requiredPermission="view_appointments">
          <DashboardLayout title="Doctor Dashboard" />
        </PermissionRoute>
      </RoleBasedRoute>
    ),
    children: [
      {
        path: ROUTES.DOCTOR_DASHBOARD,
        element: <DoctorDashboard />,
      },
      {
        path: ROUTES.DOCTOR_APPOINTMENTS,
        element: <DoctorAppointmentsPage />,
      },
    ],
  },


  // Receptionist routes
  {
    element: (
      <RoleBasedRoute allowedRoles={['receptionist' as UserRole]}>
        <PermissionRoute requiredPermission="view_appointments">
          <DashboardLayout title="Receptionist Dashboard" />
        </PermissionRoute>
      </RoleBasedRoute>
    ),
    children: [
      {
        path: ROUTES.RECEPTIONIST_DASHBOARD,
        element: <ReceptionistDashboard />,
      },
    ],
  },


  // Availability routes — shared by doctor, receptionist, clinic_admin
  {
    element: (
      <RoleBasedRoute allowedRoles={['doctor' as UserRole, 'receptionist' as UserRole, 'clinic_admin' as UserRole]}>
        <PermissionRoute requiredPermission="view_appointments">
          <DashboardLayout title="Availability Management" />
        </PermissionRoute>
      </RoleBasedRoute>
    ),
    children: [
      {
        path: ROUTES.AVAILABILITY,
        element: <AvailabilityListPage />,
      },
      {
        path: ROUTES.AVAILABILITY_DETAIL,
        element: <AvailabilityDetailPage />,
      },
    ],
  },

  // Clinic operations routes shared by Receptionist and Clinic Admin
  {
    element: (
      <RoleBasedRoute allowedRoles={['receptionist' as UserRole, 'clinic_admin' as UserRole, 'doctor' as UserRole]}>
        <PermissionRoute requiredPermission="view_appointments">
          <DashboardLayout title="Clinic Operations" />
        </PermissionRoute>
      </RoleBasedRoute>
    ),
    children: [
      {
        path: ROUTES.PATIENTS,
        element: <PatientListPage />,
      },
      {
        path: `${ROUTES.PATIENTS}/:id`,
        element: <PatientProfilePage />,
      },
      {
        path: ROUTES.PATIENT_CREATE,
        element: <CreatePatientPage />,
      },
      {
        path: `${ROUTES.PATIENT_EDIT}/:id`,
        element: <CreatePatientPage />,
      },
      {
        path: ROUTES.APPOINTMENTS,
        element: <AppointmentListPage />,
      },
      {
        path: `${ROUTES.APPOINTMENT_DETAIL}`,
        element: <AppointmentDetailPage />,
      },
      {
        path: ROUTES.APPOINTMENT_CREATE,
        element: <CreateAppointmentPage />,
      },
      {
        path: ROUTES.CALENDAR,
        element: <CalendarPage />,
      },
      {
        path: ROUTES.PRESCRIPTIONS,
        element: <PrescriptionsPage />,
      },
      {
        path: ROUTES.PRESCRIPTION_VIEW,
        element: <PrescriptionViewPage />,
      },
    ],
  },

  // Clinic Admin routes
  {
    element: (
      <RoleBasedRoute allowedRoles={['clinic_admin' as UserRole]}>
        <PermissionRoute requiredPermission="manage_clinic">
          <DashboardLayout title="Clinic Admin Dashboard" />
        </PermissionRoute>
      </RoleBasedRoute>
    ),
    children: [
      {
        path: ROUTES.CLINIC_ADMIN_DASHBOARD,
        element: <ClinicAdminDashboard />,
      },
      {
        path: ROUTES.STAFF,
        element: <StaffListPage />,
      },
      {
        path: ROUTES.STAFF_CREATE,
        element: <CreateStaffPage />,
      },
      {
        path: `${ROUTES.STAFF_EDIT}/:id`,
        element: <EditStaffPage />,
      },
      {
        path: ROUTES.CLINIC_SERVICES,
        element: <ServiceListPage />,
      },
      {
        path: ROUTES.SERVICE_CREATE,
        element: <CreateServicePage />,
      },
      {
        path: `${ROUTES.SERVICE_EDIT}/:id`,
        element: <EditServicePage />,
      },
      {
        path: ROUTES.SETTINGS,
        element: <ClinicSettingsPage />,
      },
      {
        path: ROUTES.CLINIC_AUDIT_LOGS,
        element: <ClinicAuditLogsPage />,
      },
    ],
  },

  // Super Admin routes
  {
    element: (
      <RoleBasedRoute allowedRoles={['super_admin' as UserRole]}>
        <PermissionRoute requiredPermission="manage_platform">
          <DashboardLayout title="Super Admin Dashboard" />
        </PermissionRoute>
      </RoleBasedRoute>
    ),
    children: [
      {
        path: ROUTES.SUPER_ADMIN_DASHBOARD,
        element: <SuperAdminDashboard />,
      },
      {
        path: ROUTES.CLINICS,
        element: <ClinicsListPage />,
      },
      {
        path: ROUTES.CLINIC_CREATE,
        element: <CreateClinicPage />,
      },
      {
        path: `${ROUTES.CLINIC_EDIT}/:id`,
        element: <EditClinicPage />,
      },
      {
        path: `${ROUTES.CLINIC_DETAIL}/:id`,
        element: <ClinicDetailPage />,
      },
      {
        path: ROUTES.CLINIC_ADMIN_CREATE,
        element: <CreateClinicAdminPage />,
      },
      {
        path: ROUTES.ADMIN_USERS,
        element: <AdminUsersPage />,
      },

      {
        path: ROUTES.AUDIT_LOGS,
        element: <AuditLogsPage />,
      },
      {
        path: ROUTES.SYSTEM_SETTINGS,
        element: <SystemSettingsPage />,
      },
      {
        path: ROUTES.SUBSCRIPTION_PLANS,
        element: <SubscriptionPlansPage />,
      },
      {
        path: ROUTES.SUBSCRIPTION_PLAN_CREATE,
        element: <SubscriptionPlanFormPage />,
      },
      {
        path: `${ROUTES.SUBSCRIPTION_PLAN_EDIT}/:id`,
        element: <SubscriptionPlanFormPage />,
      },
      {
        path: ROUTES.CLINIC_SUBSCRIPTIONS,
        element: <ClinicSubscriptionsPage />,
      },
    ],
  },

  // Shared profile route — accessible to all authenticated roles
  {
    element: (
      <ProtectedRoute>
        <DashboardLayout title="My Profile" />
      </ProtectedRoute>
    ),
    children: [
      {
        path: ROUTES.PROFILE,
        element: <ProfilePage />,
      },
    ],
  },

  // Clinic public booking — standalone, no Navbar/Footer, no auth guard
  // These must come BEFORE the catch-all wildcard
  {
    path: '/:clinicSlug',
    element: <ClinicBookingPage />,
  },
  {
    path: '/:clinicSlug/success',
    element: <BookingSuccessPage />,
  },

  // Error pages
  {
    path: ROUTES.NOT_FOUND,
    element: <NotFoundPage />,
  },
  {
    path: ROUTES.FORBIDDEN,
    element: <ForbiddenPage />,
  },
  {
    path: ROUTES.INTERNAL_SERVER_ERROR,
    element: <InternalServerErrorPage />,
  },

  // Catch all - redirect to home
  {
    path: '*',
    element: <Navigate to={ROUTES.NOT_FOUND} replace />,
  },
])

export default router
