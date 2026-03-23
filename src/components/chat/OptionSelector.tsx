import { useState } from 'react'
import { cn } from '#/lib/utils'

interface OptionSelectorProps {
  options: { label: string; value: string }[]
  onSelect: (value: string) => void
  disabled?: boolean
}

export function OptionSelector({ options, onSelect, disabled = false }: OptionSelectorProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const isDisabled = disabled || selected !== null

  function handleSelect(value: string) {
    if (isDisabled) return
    setSelected(value)
    onSelect(value)
  }

  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {options.map((option) => {
        const isSelected = selected === option.value
        return (
          <button
            key={option.value}
            type="button"
            disabled={isDisabled}
            onClick={() => handleSelect(option.value)}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium transition-all',
              isSelected
                ? 'bg-[var(--accent)] text-white border border-[var(--accent)]'
                : 'border border-[var(--line)] bg-[var(--surface-1)] text-[var(--ink)]',
              !isDisabled && !isSelected && 'hover:bg-[var(--surface-2)] hover:border-[var(--line-strong)] cursor-pointer',
              isDisabled && !isSelected && 'opacity-50 cursor-not-allowed',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
