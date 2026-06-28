export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  errors?: ApiError[]
}

export interface ApiError {
  field: string
  message: string
}

export interface PaginationParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: PaginationMeta
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface ApiErrorResponse {
  success: false
  message: string
  errors?: ApiError[]
}

export interface ApiSuccessResponse<T> {
  success: true
  message: string
  data: T
}