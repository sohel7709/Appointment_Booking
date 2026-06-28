import { useState, useRef, useEffect } from 'react'
import { useDrugSearch } from '@/services/queries/usePrescriptions'
import type { DrugSearchResult } from '@/types/prescription'
import { Loader2, Search } from 'lucide-react'

interface DrugSearchInputProps {
  value: string
  onChange: (drug: DrugSearchResult | null, customName?: string) => void
  placeholder?: string
}

export default function DrugSearchInput({ value, onChange, placeholder = 'Search medicine...' }: DrugSearchInputProps) {
  const [query, setQuery] = useState(value || '')
  const [open, setOpen] = useState(false)
  const [debounced, setDebounced] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const { data: results = [], isFetching } = useDrugSearch(debounced)

  function handleSelect(drug: DrugSearchResult) {
    setQuery(drug.name)
    setOpen(false)
    onChange(drug)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    setQuery(val)
    setOpen(val.trim().length >= 2)
    if (val !== value) onChange(null, val)
  }

  return (
    <div ref={containerRef} className="relative flex-1 min-w-[200px]">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => query.trim().length >= 2 && setOpen(true)}
          placeholder={placeholder}
          className="w-full pl-8 pr-3 h-9 rounded-lg border border-border/70 bg-background text-sm focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
        />
        {isFetching && (
          <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground" />
        )}
      </div>

      {open && (results.length > 0 || isFetching) && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-border/60 bg-popover shadow-lg max-h-56 overflow-y-auto">
          {results.length === 0 && isFetching ? (
            <div className="p-3 text-center text-sm text-muted-foreground">Searching...</div>
          ) : (
            <>
              {results.map((drug, i) => (
                <button
                  key={drug.id ?? i}
                  type="button"
                  className="w-full text-left px-3 py-2.5 hover:bg-accent text-sm border-b border-border/30 last:border-0"
                  onClick={() => handleSelect(drug)}
                >
                  <p className="font-medium text-foreground">{drug.name}</p>
                  {drug.composition && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{drug.composition}</p>
                  )}
                  {drug.priceInr && (
                    <p className="text-xs text-emerald-600 mt-0.5">₹{drug.priceInr}</p>
                  )}
                </button>
              ))}
              <button
                type="button"
                className="w-full text-left px-3 py-2.5 hover:bg-accent text-sm text-muted-foreground italic"
                onClick={() => { setOpen(false); onChange(null, query) }}
              >
                Add "{query}" as custom
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
