import { useState } from 'react'
import { X, Sparkles, Plus } from 'lucide-react'
import { cn } from '#/lib/utils'

interface ValuesStepProps {
  values: string[]
  onChange: (values: string[]) => void
}

const inputClass =
  'w-full rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none focus:ring-1 focus:ring-[var(--line-strong)]'

export function ValuesStep({ values, onChange }: ValuesStepProps) {
  const [input, setInput] = useState('')

  function addValue(value: string) {
    const trimmed = value.trim()
    if (!trimmed || values.includes(trimmed)) return
    onChange([...values, trimmed])
    setInput('')
  }

  function removeValue(value: string) {
    onChange(values.filter((v) => v !== value))
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      addValue(input)
    }
    if (e.key === 'Backspace' && !input && values.length > 0) {
      removeValue(values[values.length - 1])
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-semibold text-[var(--ink)]">
            Core Values
          </label>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
            title="AI suggest values"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Suggest
          </button>
        </div>

        <p className="mb-3 text-sm text-[var(--ink-soft)]">
          Type a value and press Enter to add it. These principles will guide your business model.
        </p>

        {/* Value pills */}
        {values.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {values.map((value) => (
              <span
                key={value}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-1)] px-3 py-1.5 text-sm text-[var(--ink)]"
              >
                {value}
                <button
                  type="button"
                  onClick={() => removeValue(value)}
                  className="rounded-full p-0.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--ink)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Innovation, Transparency, Customer First"
            className={cn(inputClass, 'flex-1')}
          />
          <button
            type="button"
            onClick={() => addValue(input)}
            disabled={!input.trim()}
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] transition-colors',
              input.trim()
                ? 'text-[var(--ink)] hover:bg-[var(--surface-2)]'
                : 'cursor-not-allowed text-[var(--ink-muted)] opacity-50',
            )}
            title="Add value"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-[var(--ink-muted)]">
          {values.length === 0
            ? 'No values added yet. We recommend 3-7 core values.'
            : `${values.length} value${values.length === 1 ? '' : 's'} added`}
        </p>
      </div>

      {/* Suggested values */}
      {values.length === 0 && (
        <div className="rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-1)] p-4">
          <p className="mb-2 text-xs font-medium text-[var(--ink-soft)]">Common values for inspiration:</p>
          <div className="flex flex-wrap gap-2">
            {['Innovation', 'Integrity', 'Customer Focus', 'Transparency', 'Excellence', 'Collaboration', 'Sustainability'].map(
              (suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => addValue(suggestion)}
                  className="rounded-full border border-[var(--line)] bg-[var(--surface-0)] px-3 py-1 text-xs text-[var(--ink-soft)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
                >
                  + {suggestion}
                </button>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  )
}
