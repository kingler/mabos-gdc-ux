import { useState } from 'react'
import { Plus } from 'lucide-react'

interface EntityListProps<T> {
  items: T[]
  renderItem: (item: T, index: number) => React.ReactNode
  title?: string
  emptyMessage?: string
  onAdd?: () => void
  selectable?: boolean
  onSelectionChange?: (selectedIds: string[]) => void
}

export function EntityList<T extends { id: string }>({
  items,
  renderItem,
  title,
  emptyMessage = 'No items found.',
  onAdd,
  selectable = false,
  onSelectionChange,
}: EntityListProps<T>) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const allSelected = items.length > 0 && selectedIds.size === items.length

  function toggleItem(id: string) {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelectedIds(next)
    onSelectionChange?.([...next])
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds(new Set())
      onSelectionChange?.([])
    } else {
      const all = new Set(items.map((item) => item.id))
      setSelectedIds(all)
      onSelectionChange?.([...all])
    }
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      {(title || onAdd || selectable) && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {selectable && items.length > 0 && (
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-strong)] transition-colors"
              >
                {allSelected ? 'Deselect all' : 'Select all'}
              </button>
            )}
            {title && (
              <h3 className="text-sm font-semibold text-[var(--sea-ink)]">{title}</h3>
            )}
          </div>
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="flex items-center gap-1 text-xs font-medium text-[var(--lagoon-deep)] hover:text-[var(--lagoon)] px-2 py-1 rounded-md hover:bg-[var(--surface-strong)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          )}
        </div>
      )}

      {/* Items */}
      {items.length === 0 ? (
        <div className="text-sm text-[var(--sea-ink-soft)] py-6 text-center rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface)]">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item, index) => (
            <div key={item.id} className="flex items-start gap-2">
              {selectable && (
                <input
                  type="checkbox"
                  checked={selectedIds.has(item.id)}
                  onChange={() => toggleItem(item.id)}
                  className="mt-2.5 shrink-0 accent-[var(--lagoon)]"
                />
              )}
              <div className="flex-1 min-w-0">{renderItem(item, index)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
