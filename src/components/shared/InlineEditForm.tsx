import { useState } from 'react'
import { Check, X, Sparkles } from 'lucide-react'
import { cn } from '#/lib/utils'

interface FormField {
  key: string
  label: string
  type: 'text' | 'textarea' | 'select' | 'number'
  value: string | number
  options?: { label: string; value: string }[]
  generateable?: boolean
}

interface InlineEditFormProps {
  entityCode: string
  fields: FormField[]
  onSave?: (values: Record<string, string | number>) => void
  onCancel?: () => void
  onGenerate?: (fieldKey: string) => void
}

export function InlineEditForm({
  entityCode,
  fields,
  onSave,
  onCancel,
  onGenerate,
}: InlineEditFormProps) {
  const [values, setValues] = useState<Record<string, string | number>>(() => {
    const initial: Record<string, string | number> = {}
    for (const f of fields) {
      initial[f.key] = f.value
    }
    return initial
  })

  function handleChange(key: string, val: string | number) {
    setValues((prev) => ({ ...prev, [key]: val }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSave?.(values)
  }

  const inputClasses =
    'border border-[var(--line)] rounded-lg px-3 py-2 bg-[var(--surface)] text-[var(--sea-ink)] w-full text-sm focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)] focus:border-transparent'

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--surface)]">
        <span className="text-sm font-semibold text-[var(--sea-ink)]">
          Edit {entityCode}
        </span>
      </div>

      {/* Fields */}
      <div className="space-y-4 px-4 py-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label
              htmlFor={`field-${field.key}`}
              className="block text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider mb-1 font-medium"
            >
              {field.label}
            </label>

            <div className="relative flex items-start gap-1.5">
              {field.type === 'text' && (
                <input
                  id={`field-${field.key}`}
                  type="text"
                  value={String(values[field.key] ?? '')}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className={cn(inputClasses, 'flex-1')}
                />
              )}

              {field.type === 'number' && (
                <input
                  id={`field-${field.key}`}
                  type="number"
                  value={values[field.key] ?? ''}
                  onChange={(e) =>
                    handleChange(
                      field.key,
                      e.target.value === '' ? '' : Number(e.target.value),
                    )
                  }
                  className={cn(inputClasses, 'flex-1')}
                />
              )}

              {field.type === 'textarea' && (
                <textarea
                  id={`field-${field.key}`}
                  rows={3}
                  value={String(values[field.key] ?? '')}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className={cn(inputClasses, 'flex-1 resize-y')}
                />
              )}

              {field.type === 'select' && (
                <select
                  id={`field-${field.key}`}
                  value={String(values[field.key] ?? '')}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className={cn(inputClasses, 'flex-1')}
                >
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              {field.generateable && onGenerate && (
                <button
                  type="button"
                  onClick={() => onGenerate(field.key)}
                  title="Generate with AI"
                  className="shrink-0 mt-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-2 text-[var(--lagoon)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-[var(--line)]">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--lagoon)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Check className="h-4 w-4" />
          Save
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--sea-ink-soft)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
