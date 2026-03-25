import { useState, useCallback } from 'react'
import { cn } from '#/lib/utils'

interface FormField {
  name: string
  label: string
  type: 'text' | 'textarea' | 'select' | 'radio-cards' | 'tags'
  placeholder?: string
  options?: Array<{ value: string; label: string; description?: string }>
  required?: boolean
}

interface InlineFormProps {
  fields: FormField[]
  onSubmit: (data: Record<string, any>) => void
  onAiSuggest?: (fieldName: string) => void
  submitLabel?: string
}

function TagInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
}) {
  const [input, setInput] = useState('')

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && input.trim()) {
      e.preventDefault()
      if (!value.includes(input.trim())) {
        onChange([...value, input.trim()])
      }
      setInput('')
    }
    if (e.key === 'Backspace' && !input && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  function removeTag(idx: number) {
    onChange(value.filter((_, i) => i !== idx))
  }

  return (
    <div className="border border-[var(--line)] rounded-lg px-3 py-2 flex flex-wrap gap-1.5 items-center bg-[var(--surface-0)] focus-within:border-[var(--line-strong)] transition-colors">
      {value.map((tag, idx) => (
        <span
          key={idx}
          className="inline-flex items-center gap-1 bg-[var(--surface-2)] text-[var(--ink)] text-sm px-2.5 py-0.5 rounded-full"
        >
          {tag}
          <button
            type="button"
            onClick={() => removeTag(idx)}
            className="text-[var(--ink-muted)] hover:text-[var(--ink)] text-xs ml-0.5"
          >
            x
          </button>
        </span>
      ))}
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={value.length === 0 ? placeholder : 'Type and press Enter...'}
        className="flex-1 min-w-[120px] bg-transparent outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
      />
    </div>
  )
}

export function InlineForm({ fields, onSubmit, onAiSuggest, submitLabel = 'Continue' }: InlineFormProps) {
  const [formData, setFormData] = useState<Record<string, any>>(() => {
    const init: Record<string, any> = {}
    for (const f of fields) {
      init[f.name] = f.type === 'tags' ? [] : ''
    }
    return init
  })

  const handleChange = useCallback((name: string, value: any) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-[var(--line)] rounded-xl p-5 bg-[var(--surface-0)] max-w-lg"
    >
      <div className="space-y-4">
        {fields.map((field) => (
          <div key={field.name}>
            <label className="block text-sm font-medium text-[var(--ink)] mb-1.5">
              {field.label}
              {field.required && <span className="text-[var(--ink-muted)]"> *</span>}
            </label>

            {field.type === 'text' && (
              <input
                type="text"
                value={formData[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                placeholder={field.placeholder}
                className="w-full border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[var(--ink)] bg-[var(--surface-0)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--line-strong)] transition-colors"
              />
            )}

            {field.type === 'textarea' && (
              <div>
                <textarea
                  value={formData[field.name] || ''}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  rows={3}
                  className="w-full border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[var(--ink)] bg-[var(--surface-0)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--line-strong)] transition-colors resize-none"
                />
                {onAiSuggest && (
                  <button
                    type="button"
                    onClick={() => onAiSuggest(field.name)}
                    className="mt-1.5 text-xs text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors"
                  >
                    ✦ Help me write this
                  </button>
                )}
              </div>
            )}

            {field.type === 'select' && field.options && (
              <select
                value={formData[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full border border-[var(--line)] rounded-lg px-3 py-2 text-sm text-[var(--ink)] bg-[var(--surface-0)] focus:outline-none focus:border-[var(--line-strong)] transition-colors"
              >
                <option value="">{field.placeholder || 'Select...'}</option>
                {field.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            {field.type === 'radio-cards' && field.options && (
              <div className="grid grid-cols-2 gap-2">
                {field.options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleChange(field.name, opt.value)}
                    className={cn(
                      'border rounded-lg p-3 text-left text-sm transition-all',
                      formData[field.name] === opt.value
                        ? 'border-[var(--ink)] bg-[var(--surface-1)]'
                        : 'border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-1)]',
                    )}
                  >
                    <div className="font-medium text-[var(--ink)]">{opt.label}</div>
                    {opt.description && (
                      <div className="text-xs text-[var(--ink-muted)] mt-0.5">{opt.description}</div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {field.type === 'tags' && (
              <TagInput
                value={formData[field.name] || []}
                onChange={(tags) => handleChange(field.name, tags)}
                placeholder={field.placeholder}
              />
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          className="bg-[var(--ink)] text-[var(--surface-0)] rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          {submitLabel} →
        </button>
      </div>
    </form>
  )
}
