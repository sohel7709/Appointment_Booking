import { useState } from 'react'
import MedicineRow from './MedicineRow'
import type { PrescribedMedicineDto } from '@/types/prescription'
import { Plus, Pill } from 'lucide-react'
import { Button } from '@/components/ui'

const EMPTY_MEDICINE: PrescribedMedicineDto = {
  drugName: '',
  composition: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
}

interface PrescriptionBuilderProps {
  medicines: PrescribedMedicineDto[]
  advice: string
  onChange: (medicines: PrescribedMedicineDto[], advice: string) => void
}

export default function PrescriptionBuilder({ medicines, advice, onChange }: PrescriptionBuilderProps) {
  function addMedicine() {
    onChange([...medicines, { ...EMPTY_MEDICINE }], advice)
  }

  function updateMedicine(index: number, updated: PrescribedMedicineDto) {
    const next = medicines.map((m, i) => (i === index ? updated : m))
    onChange(next, advice)
  }

  function removeMedicine(index: number) {
    onChange(medicines.filter((_, i) => i !== index), advice)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Pill className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Medicines</span>
          {medicines.length > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary font-medium">
              {medicines.length}
            </span>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-lg h-8 text-xs gap-1"
          onClick={addMedicine}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Medicine
        </Button>
      </div>

      {medicines.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/60 p-6 text-center">
          <Pill className="mx-auto h-8 w-8 text-muted-foreground/40 mb-2" />
          <p className="text-sm text-muted-foreground">No medicines added yet</p>
          <p className="text-xs text-muted-foreground/70 mt-0.5">Click "Add Medicine" to start prescribing</p>
        </div>
      ) : (
        <div className="space-y-2">
          {medicines.map((med, i) => (
            <MedicineRow
              key={i}
              medicine={med}
              index={i}
              onChange={updateMedicine}
              onRemove={removeMedicine}
            />
          ))}
        </div>
      )}

      {/* General Advice */}
      <div className="space-y-1.5 pt-1">
        <label className="text-sm font-medium">General Advice</label>
        <textarea
          className="w-full rounded-xl border border-border/70 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
          rows={2}
          placeholder="e.g. Avoid cold water, take rest, avoid spicy food..."
          value={advice}
          onChange={(e) => onChange(medicines, e.target.value)}
        />
      </div>
    </div>
  )
}
