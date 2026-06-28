export type BillingCycle = 'monthly' | 'quarterly' | 'semi_annually' | 'yearly'
export type SubscriptionStatus = 'active' | 'trial' | 'expired' | 'suspended' | 'cancelled'

export interface SubscriptionPlan {
  id: string
  name: string
  description: string
  price: number
  billingCycle: BillingCycle
  features: string[]
  maxDoctors: number
  maxAppointmentsPerMonth: number
  trialDays: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ClinicSubscription {
  id: string
  clinicId: string
  clinicName: string
  clinicEmail: string
  plan: SubscriptionPlan | null
  status: SubscriptionStatus
  startDate: string | null
  endDate: string | null
  trialEndsAt: string | null
  autoRenew: boolean
  createdAt: string
  updatedAt: string
}

export interface CreatePlanData {
  name: string
  description: string
  price: number
  billingCycle: BillingCycle
  features: string[]
  maxDoctors: number
  maxAppointmentsPerMonth: number
  trialDays: number
  isActive: boolean
}

export interface UpdatePlanData extends CreatePlanData {
  id: string
}

export interface AssignPlanData {
  planId: string
  startDate?: string
  endDate?: string
  autoRenew?: boolean
}

export interface ExtendTrialData {
  days: number
}
