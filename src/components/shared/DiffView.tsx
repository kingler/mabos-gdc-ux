import { Check, Undo2 } from 'lucide-react'
import { cn } from '#/lib/utils'

interface DiffField {
  label: string
  oldValue: string | number | null | undefined
  newValue: string | number | null | undefined
}

interface DiffViewProps {
  entityCode: string
  fields: DiffField[]
  onApply?: () => void
  onRevert?: () => void
}

function formatValue(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '(empty)'
  return String(v)
}

export function DiffView({ entityCode, fields, onApply, onRevert }: DiffViewProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--surface)]">
        <span className="text-sm font-semibold text-[var(--sea-ink)]">
          Changes to {entityCode}
        </span>
      </div>

      {/* Fields */}
      <div className="divide-y divide-[var(--line)]">
        {fields.map((field) => {
          const unchanged =
            formatValue(field.oldValue) === formatValue(field.newValue)

          return (
            <div key={field.label} className="px-4 py-2.5">
              <div className="text-xs font-medium text-[var(--sea-ink-soft)] uppercase tracking-wider mb-1.5">
                {field.label}
              </div>

              {unchanged ? (
                <div className="text-sm text-[var(--sea-ink-soft)] italic">
                  unchanged — {formatValue(field.oldValue)}
                </div>
              ) : (
                <div className="space-y-1 font-mono text-sm">
                  <div
                    className={cn(
                      'rounded px-2 py-1 line-through',
                      'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400',
                    )}
                  >
                    − {formatValue(field.oldValue)}
                  </div>
                  <div
                    className={cn(
                      'rounded px-2 py-1',
                      'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400',
                    )}
                  >
                    + {formatValue(field.newValue)}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-[var(--line)]">
        {onApply && (
          <button
            type="button"
            onClick={onApply}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--palm)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Check className="h-4 w-4" />
            Apply
          </button>
        )}
        {onRevert && (
          <button
            type="button"
            onClick={onRevert}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--sea-ink-soft)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
            Revert
          </button>
        )}
      </div>
    </div>
  )
}
