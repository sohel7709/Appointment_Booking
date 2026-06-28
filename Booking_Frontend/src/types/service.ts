export interface Service {
  id: string
  name: string
  description?: string
  category?: string
  duration: number // in minutes
  price: number
  isActive: boolean
  clinicId?: string
  createdAt: string
  updatedAt: string
}

export interface CreateServiceData {
  name: string
  description?: string
  category?: string
  duration: number
  price: number
}

export interface UpdateServiceData extends CreateServiceData {
  id: string
}