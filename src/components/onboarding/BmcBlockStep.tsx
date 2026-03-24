import { useState } from 'react'
import { Plus, Pencil, Trash2, Sparkles, X, Check } from 'lucide-react'
import { cn } from '#/lib/utils'

export interface BmcItem {
  id: string
  title: string
  description: string
  metrics?: string
  priority?: 'primary' | 'secondary' | 'experimental'
}

interface BmcBlockStepProps {
  blockType: string
  title: string
  description: string
  helpText: string
  items: BmcItem[]
  onItemsChange: (items: BmcItem[]) => void
}

const PRIORITY_LABELS: Record<string, { label: string; style: string }> = {
  primary: { label: 'Primary', style: 'bg-[var(--surface-3)] text-[var(--ink)]' },
  secondary: { label: 'Secondary', style: 'bg-[var(--surface-2)] text-[var(--ink-soft)]' },
  experimental: { label: 'Experimental', style: 'bg-[var(--surface-2)] text-[var(--ink-muted)]' },
}

const inputClass =
  'w-full rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none focus:ring-1 focus:ring-[var(--line-strong)]'

function generateId() {
  return Math.random().toString(36).slice(2, 10)
}

function InlineItemForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: BmcItem
  onSave: (item: BmcItem) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [metrics, setMetrics] = useState(initial?.metrics ?? '')
  const [priority, setPriority] = useState<BmcItem['priority']>(initial?.priority ?? 'primary')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    onSave({
      id: initial?.id ?? generateId(),
      title: title.trim(),
      description: description.trim(),
      metrics: metrics.trim() || undefined,
      priority,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[var(--line-strong)] bg-[var(--surface-0)] p-4 space-y-3"
    >
      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Enterprise clients"
          className={inputClass}
          autoFocus
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description..."
          rows={2}
          className={cn(inputClass, 'resize-none')}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
          Metrics <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
        </label>
        <input
          type="text"
          value={metrics}
          onChange={(e) => setMetrics(e.target.value)}
          placeholder="e.g. 40% of revenue"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[var(--ink-soft)]">Priority</label>
        <div className="flex gap-2">
          {(['primary', 'secondary', 'experimental'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriority(p)}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors',
                priority === p
                  ? 'border border-[var(--accent)] bg-[var(--surface-2)] text-[var(--ink)]'
                  : 'border border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--line-strong)]',
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md px-3 py-1.5 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-2)]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!title.trim()}
          className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Check className="h-3 w-3" />
          {initial ? 'Update' : 'Add'}
        </button>
      </div>
    </form>
  )
}

export function BmcBlockStep({
  blockType,
  title,
  description,
  helpText,
  items,
  onItemsChange,
}: BmcBlockStepProps) {
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  function addItem(item: BmcItem) {
    onItemsChange([...items, item])
    setShowForm(false)
  }

  function updateItem(item: BmcItem) {
    onItemsChange(items.map((i) => (i.id === item.id ? item : i)))
    setEditingId(null)
  }

  function deleteItem(id: string) {
    onItemsChange(items.filter((i) => i.id !== id))
  }

  return (
    <div className="space-y-4">
      {/* Help text */}
      <div className="rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-1)] px-4 py-3">
        <p className="text-sm text-[var(--ink-soft)]">{helpText}</p>
      </div>

      {/* Item list */}
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item) =>
            editingId === item.id ? (
              <InlineItemForm
                key={item.id}
                initial={item}
                onSave={updateItem}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div
                key={item.id}
                className="group flex items-start gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] p-4 transition-colors hover:border-[var(--line-strong)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-[var(--ink)]">{item.title}</h4>
                    {item.priority && (
                      <span
                        className={cn(
                          'rounded px-1.5 py-0.5 text-[0.65rem] font-medium',
                          PRIORITY_LABELS[item.priority]?.style,
                        )}
                      >
                        {PRIORITY_LABELS[item.priority]?.label}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <p className="mt-1 text-sm text-[var(--ink-soft)]">{item.description}</p>
                  )}
                  {item.metrics && (
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">{item.metrics}</p>
                  )}
                </div>

                <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => setEditingId(item.id)}
                    className="rounded-md p-1.5 text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(item.id)}
                    className="rounded-md p-1.5 text-[var(--ink-soft)] transition-colors hover:bg-red-50 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ),
          )}
        </div>
      )}

      {/* Add new form (inline) */}
      {showForm ? (
        <InlineItemForm onSave={addItem} onCancel={() => setShowForm(false)} />
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[var(--line)] px-4 py-2.5 text-sm font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
          >
            <Plus className="h-4 w-4" />
            Add {title.replace(/s$/, '')}
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
            title="AI suggest items"
          >
            <Sparkles className="h-4 w-4" />
            AI Suggest
          </button>
        </div>
      )}

      {/* Empty state */}
      {items.length === 0 && !showForm && (
        <p className="text-xs text-[var(--ink-muted)]">
          No items yet. Add items manually or use AI suggestions.
        </p>
      )}
    </div>
  )
}
