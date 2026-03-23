import { Check, Pencil, X } from 'lucide-react'
import { cn } from '#/lib/utils'

interface BatchPhase {
  label: string
  items: { id: string; code: string; name: string; approved: boolean }[]
}

interface BatchApprovalProps {
  phases: BatchPhase[]
  onApproveAll?: () => void
  onEdit?: () => void
  onReject?: () => void
  onToggleItem?: (id: string, approved: boolean) => void
}

export function BatchApproval({
  phases,
  onApproveAll,
  onEdit,
  onReject,
  onToggleItem,
}: BatchApprovalProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] overflow-hidden">
      {/* Phases */}
      <div className="divide-y divide-[var(--line)]">
        {phases.map((phase) => (
          <div key={phase.label} className="px-4 py-3">
            <div className="text-xs font-semibold text-[var(--sea-ink-soft)] uppercase tracking-wider mb-2">
              {phase.label}
            </div>
            <div className="space-y-1.5">
              {phase.items.map((item) => (
                <label
                  key={item.id}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-2 py-1.5 cursor-pointer transition-colors',
                    'hover:bg-[var(--surface)]',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={item.approved}
                    onChange={(e) => onToggleItem?.(item.id, e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--line)] text-[var(--lagoon)] accent-[var(--lagoon)]"
                  />
                  <span className="text-xs font-semibold text-[var(--lagoon-deep)]">
                    {item.code}
                  </span>
                  <span className="text-sm text-[var(--sea-ink)] truncate">
                    {item.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-[var(--line)]">
        {onApproveAll && (
          <button
            type="button"
            onClick={onApproveAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--lagoon)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Check className="h-4 w-4" />
            All
          </button>
        )}
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--sea-ink-soft)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>
        )}
        {onReject && (
          <button
            type="button"
            onClick={onReject}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
            Reject
          </button>
        )}
      </div>
    </div>
  )
}
