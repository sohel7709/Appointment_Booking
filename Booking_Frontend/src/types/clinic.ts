export interface Clinic {
  id: string
  name: string
  email: string
  phone: string
  address: Address
  logo?: string
  banner?: string
  description?: string
  workingHours: WorkingHours[]
  isActive: boolean
  subscriptionPlan?: SubscriptionPlan
  createdAt: string
  updatedAt: string
}

export interface Address {
  street: string
  city: string
  state: string
  zipCode: string
  country: string
}

export interface WorkingHours {
  dayOfWeek: number
  startTime: string
  endTime: string
  isOpen: boolean
}

export interface SubscriptionPlan {
  id: string
  name: string
  description: string
  price: number
  features: string[]
  maxDoctors: number
  maxAppointmentsPerMonth: number
  isActive: boolean
}