import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePatientPrescriptions } from '@/services/queries/usePrescriptions'
import { usePatients } from '@/services/queries/usePatients'
import { Skeleton } from '@/components/feedback'
import { Button, Input } from '@/components/ui'
import { FileText, Download, Eye, Pill, Search, User } from 'lucide-react'
import { API_ENDPOINTS, apiClient } from '@/services/api'

function formatDate(dateStr?: string) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function PatientPrescriptions({ patientId }: { patientId: string }) {
  const [page, setPage] = useState(0)
  const navigate = useNavigate()
  const { data, isLoading } = usePatientPrescriptions(patientId, page, 5)
  const prescriptions = data?.data ?? []
  const pagination = data?.pagination

  async function handleDownload(prescriptionId: string, rxRef: string) {
    try {
      const res = await apiClient.get(API_ENDPOINTS.PRESCRIPTIONS.PDF(prescriptionId), {
        responseType: 'blob',
      })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `${rxRef}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Failed to download PDF')
    }
  }

  if (isLoading) return (
    <div className="space-y-2 mt-3">
      {[1, 2].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
    </div>
  )

  if (prescriptions.length === 0) return (
    <p className="text-sm text-muted-foreground mt-3 text-center py-4">
      No prescriptions found for this patient.
    </p>
  )

  return (
    <div className="mt-3 space-y-2">
      {prescriptions.map((rx: any) => (
        <div key={rx.id} className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3">
          <div className="h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
            <FileText className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">{rx.rxReference}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatDate(rx.prescriptionDate)} · {rx.doctorName ?? 'Doctor'} · {rx.medicines?.length ?? 0} medicine(s)
            </p>
            {rx.diagnosis && (
              <p className="text-xs text-muted-foreground truncate">{rx.diagnosis}</p>
            )}
          </div>
          <div className="flex gap-1.5 shrink-0">
            <Button
              variant="outline" size="sm"
              className="h-8 px-2 rounded-lg gap-1 text-xs"
              onClick={() => navigate(`/appointments/${rx.appointmentId}/prescription`)}
            >
              <Eye className="h-3.5 w-3.5" /> View
            </Button>
            <Button
              variant="outline" size="sm"
              className="h-8 px-2 rounded-lg gap-1 text-xs"
              onClick={() => handleDownload(rx.id, rx.rxReference)}
            >
              <Download className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        </div>
      ))}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Prev</Button>
          <Button variant="outline" size="sm" disabled={!pagination.hasNextPage} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  )
}

export default function PrescriptionsPage() {
  const [search, setSearch] = useState('')
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)
  const [selectedPatientName, setSelectedPatientName] = useState('')

  const { data: patientsData, isLoading: isLoadingPatients } = usePatients({ search, limit: 8 })
  const patients = patientsData?.data ?? []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Prescriptions</h2>
        <p className="text-muted-foreground">Search a patient to view their prescription history</p>
      </div>

      {/* Patient Search */}
      <div className="rounded-2xl border border-border/60 bg-card p-5 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patient by name or mobile..."
            value={search}
            onChange={e => { setSearch(e.target.value); setSelectedPatientId(null) }}
            className="pl-9 rounded-xl"
          />
        </div>

        {/* Patient results */}
        {search.trim().length >= 2 && (
          <div className="space-y-1.5">
            {isLoadingPatients ? (
              <Skeleton className="h-12 w-full rounded-xl" />
            ) : patients.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-3">No patients found</p>
            ) : (
              patients.map((p: any) => (
                <button
                  key={p.id}
                  className={`w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    selectedPatientId === p.id
                      ? 'border-primary/60 bg-primary/5'
                      : 'border-border/60 hover:border-primary/30 hover:bg-accent/40'
                  }`}
                  onClick={() => { setSelectedPatientId(p.id); setSelectedPatientName(p.name) }}
                >
                  <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                    {p.name?.charAt(0)?.toUpperCase() ?? <User className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.mobile ?? '—'}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Prescriptions for selected patient */}
      {selectedPatientId && (
        <div className="rounded-2xl border border-border/60 bg-card p-5">
          <div className="flex items-center gap-2 mb-1">
            <Pill className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Prescriptions — {selectedPatientName}</h3>
          </div>
          <PatientPrescriptions patientId={selectedPatientId} />
        </div>
      )}

      {/* Empty state when no search yet */}
      {search.trim().length < 2 && !selectedPatientId && (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card p-12 text-center">
          <Pill className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="font-medium text-muted-foreground">Search for a patient above</p>
          <p className="text-sm text-muted-foreground/70 mt-1">Type at least 2 characters to find patients</p>
        </div>
      )}
    </div>
  )
}
