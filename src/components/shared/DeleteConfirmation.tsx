import { AlertTriangle, Trash2, X } from 'lucide-react'

interface CascadeItem {
  count: number
  label: string
}

interface DeleteConfirmationProps {
  entityCode: string
  entityName: string
  cascadeItems?: CascadeItem[]
  onConfirm?: () => void
  onCancel?: () => void
}

export function DeleteConfirmation({
  entityCode,
  entityName,
  cascadeItems,
  onConfirm,
  onCancel,
}: DeleteConfirmationProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] overflow-hidden border-l-4 border-l-red-500">
      {/* Warning header */}
      <div className="flex items-start gap-3 px-4 py-4">
        <div className="mt-0.5 rounded-full bg-red-100 p-2 dark:bg-red-900/30">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[var(--sea-ink)]">
            Delete {entityCode} &lsquo;{entityName}&rsquo;?
          </h3>
          <p className="mt-1 text-sm text-[var(--sea-ink-soft)]">
            This action cannot be undone.
          </p>
        </div>
      </div>

      {/* Cascade warning */}
      {cascadeItems && cascadeItems.length > 0 && (
        <div className="mx-4 mb-3 rounded-lg bg-amber-50 px-3 py-2.5 dark:bg-amber-900/20">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 mb-1.5">
            This will also remove:
          </p>
          <ul className="space-y-0.5">
            {cascadeItems.map((item) => (
              <li
                key={item.label}
                className="text-sm text-amber-700 dark:text-amber-400 flex items-center gap-1.5"
              >
                <span className="h-1 w-1 rounded-full bg-amber-500 shrink-0" />
                {item.count} {item.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-[var(--line)]">
        {onConfirm && (
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Confirm
          </button>
        )}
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
    </div>
  )
}
