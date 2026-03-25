import { useState, type ReactNode } from 'react'
import { cn } from '#/lib/utils'

interface ChoiceCardsProps {
  choices: Array<{ id: string; icon: ReactNode; title: string; description: string }>
  onSelect: (id: string) => void
}

export function ChoiceCards({ choices, onSelect }: ChoiceCardsProps) {
  const [selected, setSelected] = useState<string | null>(null)

  function handleSelect(id: string) {
    setSelected(id)
    onSelect(id)
  }

  return (
    <div className="grid grid-cols-2 gap-3 max-w-md">
      {choices.map((choice) => (
        <button
          key={choice.id}
          onClick={() => handleSelect(choice.id)}
          className={cn(
            'border rounded-xl p-5 text-left cursor-pointer transition-all',
            selected === choice.id
              ? 'border-[var(--ink)] bg-[var(--surface-1)]'
              : 'border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-1)]',
          )}
        >
          <div className="mb-2 text-[var(--ink-soft)]">{choice.icon}</div>
          <div className="font-semibold text-[var(--ink)]">{choice.title}</div>
          <div className="text-sm text-[var(--ink-soft)] mt-1">{choice.description}</div>
        </button>
      ))}
    </div>
  )
}
