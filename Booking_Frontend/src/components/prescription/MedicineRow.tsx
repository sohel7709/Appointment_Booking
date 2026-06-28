import DrugSearchInput from '@/components/forms/DrugSearchInput'
import type { DrugSearchResult, PrescribedMedicineDto } from '@/types/prescription'
import { X } from 'lucide-react'

const FREQUENCY_OPTIONS = [
  'Once daily',
  'Twice daily',
  'Thrice daily',
  'Four times daily',
  'Every 8 hours',
  'Every 12 hours',
  'SOS (as needed)',
  'Other',
]

interface MedicineRowProps {
  medicine: PrescribedMedicineDto
  index: number
  onChange: (index: number, updated: PrescribedMedicineDto) => void
  onRemove: (index: number) => void
}

export default function MedicineRow({ medicine, index, onChange, onRemove }: MedicineRowProps) {
  function set(field: keyof PrescribedMedicineDto, value: string) {
    onChange(index, { ...medicine, [field]: value })
  }

  function handleDrugSelect(drug: DrugSearchResult | null, customName?: string) {
    if (drug) {
      onChange(index, { ...medicine, drugName: drug.name, composition: drug.composition ?? '' })
    } else if (customName !== undefined) {
      onChange(index, { ...medicine, drugName: customName })
    }
  }

  return (
    <div className="flex flex-wrap items-start gap-2 p-3 rounded-xl border border-border/60 bg-muted/20">
      {/* Drug name (search) */}
      <DrugSearchInput
        value={medicine.drugName}
        onChange={handleDrugSelect}
        placeholder="Medicine name..."
      />

      {/* Dosage */}
      <input
        type="text"
        placeholder="Dose"
        value={medicine.dosage}
        onChange={(e) => set('dosage', e.target.value)}
        className="w-24 h-9 px-2.5 rounded-lg border border-border/70 bg-background text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
      />

      {/* Frequency */}
      <select
        value={medicine.frequency}
        onChange={(e) => set('frequency', e.target.value)}
        className="h-9 w-36 px-2 rounded-lg border border-border/70 bg-background text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
      >
        <option value="">Frequency</option>
        {FREQUENCY_OPTIONS.map((f) => (
          <option key={f} value={f}>{f}</option>
        ))}
      </select>

      {/* Duration */}
      <input
        type="text"
        placeholder="Duration"
        value={medicine.duration}
        onChange={(e) => set('duration', e.target.value)}
        className="w-24 h-9 px-2.5 rounded-lg border border-border/70 bg-background text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
      />

      {/* Instructions */}
      <input
        type="text"
        placeholder="Instructions"
        value={medicine.instructions ?? ''}
        onChange={(e) => set('instructions', e.target.value)}
        className="w-32 h-9 px-2.5 rounded-lg border border-border/70 bg-background text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
      />

      {/* Remove */}
      <button
        type="button"
        onClick={() => onRemove(index)}
        className="h-9 w-9 flex items-center justify-center rounded-lg hover:bg-red-100 dark:hover:bg-red-900/20 text-red-500 transition-colors shrink-0"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
