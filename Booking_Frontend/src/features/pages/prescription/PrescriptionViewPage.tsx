import { useParams, useNavigate } from 'react-router-dom'
import { useGetPrescription } from '@/services/queries/usePrescriptions'
import { Skeleton } from '@/components/feedback'
import { Button } from '@/components/ui'
import { ArrowLeft, Download, Printer, FileText, Pill } from 'lucide-react'
import { API_ENDPOINTS, apiClient } from '@/services/api'

function formatDate(dateStr?: string) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default function PrescriptionViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: rx, isLoading, error } = useGetPrescription(id ?? '')

  async function handleDownload() {
    if (!rx) return
    try {
      const res = await apiClient.get(API_ENDPOINTS.PRESCRIPTIONS.PDF(rx.id), { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `${rx.rxReference}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Failed to download PDF')
    }
  }

  if (isLoading) return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  )

  if (error || !rx) return (
    <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center">
      <p className="text-destructive">Prescription not found.</p>
      <Button variant="outline" className="mt-3" onClick={() => navigate(-1)}>Go Back</Button>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Back + actions */}
      <div className="flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button size="sm" className="rounded-xl gap-1.5" onClick={handleDownload}>
            <Download className="h-4 w-4" /> Download PDF
          </Button>
        </div>
      </div>

      {/* Prescription card */}
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden print:shadow-none">
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-purple-700 px-6 py-5 text-white">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold">Prescription</h2>
              <p className="text-violet-200 text-sm mt-0.5">{rx.rxReference}</p>
            </div>
            <FileText className="h-8 w-8 text-violet-300" />
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Patient + Doctor info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Patient</p>
              <p className="font-semibold">{rx.patientName ?? '—'}</p>
              {rx.patientAge && <p className="text-muted-foreground">{rx.patientAge} yrs · {rx.patientGender ?? ''}</p>}
              {rx.patientMobile && <p className="text-muted-foreground">{rx.patientMobile}</p>}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Doctor</p>
              <p className="font-semibold">{rx.doctorName ?? '—'}</p>
              {rx.doctorQualification && <p className="text-muted-foreground">{rx.doctorQualification}</p>}
              {rx.doctorRegNumber && <p className="text-muted-foreground">Reg: {rx.doctorRegNumber}</p>}
            </div>
          </div>

          <div className="h-px bg-border/60" />

          {/* Date + follow-up */}
          <div className="flex gap-8 text-sm">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Date</p>
              <p className="font-medium mt-0.5">{formatDate(rx.prescriptionDate)}</p>
            </div>
            {rx.followUpDate && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Follow-up</p>
                <p className="font-medium mt-0.5">{formatDate(rx.followUpDate)}</p>
              </div>
            )}
          </div>

          {/* Diagnosis */}
          {rx.diagnosis && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 p-3.5">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-1">Diagnosis</p>
              <p className="text-sm">{rx.diagnosis}</p>
            </div>
          )}

          {/* Medicines */}
          {rx.medicines && rx.medicines.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Pill className="h-4 w-4 text-primary" />
                <p className="text-sm font-semibold">Rx — Medicines</p>
              </div>
              <div className="space-y-2">
                {rx.medicines.map((med, i) => (
                  <div key={i} className="rounded-xl border border-border/60 bg-muted/20 p-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <div className="col-span-2">
                      <span className="font-semibold">{med.drugName}</span>
                      {med.composition && <span className="text-muted-foreground text-xs ml-2">({med.composition})</span>}
                    </div>
                    <div><span className="text-muted-foreground text-xs">Dose:</span> {med.dosage}</div>
                    <div><span className="text-muted-foreground text-xs">Freq:</span> {med.frequency}</div>
                    <div><span className="text-muted-foreground text-xs">Duration:</span> {med.duration}</div>
                    {med.instructions && <div className="col-span-2"><span className="text-muted-foreground text-xs">Note:</span> {med.instructions}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Advice */}
          {rx.advice && (
            <div className="rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 p-3.5">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide mb-1">General Advice</p>
              <p className="text-sm">{rx.advice}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
