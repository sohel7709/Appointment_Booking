export interface DrugSearchResult {
  id?: string
  name: string
  composition?: string
  manufacturer?: string
  packSize?: string
  priceInr?: number
}

export interface PrescribedMedicineDto {
  drugName: string
  composition?: string
  dosage: string
  frequency: string
  duration: string
  instructions?: string
}

export interface PrescriptionRequest {
  diagnosis?: string
  treatment?: string
  medicines?: PrescribedMedicineDto[]
  advice?: string
  followUpDays?: number
}

export interface PrescriptionResponse {
  id: string
  rxReference: string
  appointmentId: string
  clinicId: string
  patientId: string
  patientName?: string
  patientMobile?: string
  patientAge?: number
  patientGender?: string
  doctorId?: string
  doctorName?: string
  doctorQualification?: string
  doctorRegNumber?: string
  prescriptionDate?: string
  diagnosis?: string
  medicines?: PrescribedMedicineDto[]
  advice?: string
  followUpDate?: string
  pdfUrl?: string
  sentViaWhatsApp: boolean
  whatsappSentAt?: string
}
