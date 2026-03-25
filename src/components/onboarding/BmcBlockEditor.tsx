import { useState, useEffect, useRef } from 'react'
import { cn } from '#/lib/utils'

interface BmcItem {
  title: string
  description: string
}

interface BmcBlockEditorProps {
  blockType: string
  blockLabel: string
  description: string
  items: BmcItem[]
  /** Items injected externally (e.g. from AI suggestions). Merged into state when changed. */
  additionalItems?: BmcItem[]
  onSave: (items: BmcItem[]) => void
  onAiSuggest?: () => void
  /** True while AI suggestions are being fetched */
  aiLoading?: boolean
}

function ItemCard({
  item,
  onEdit,
  onDelete,
}: {
  item: BmcItem
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="group border border-[var(--line)] rounded-lg p-3 flex items-start justify-between hover:border-[var(--line-strong)] transition-colors">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-[var(--ink)]">{item.title}</div>
        {item.description && (
          <div className="text-xs text-[var(--ink-soft)] mt-0.5 line-clamp-2">
            {item.description}
          </div>
        )}
      </div>
      <div className="flex gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={onEdit}
          className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] px-1.5 py-0.5"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] px-1.5 py-0.5"
        >
          Del
        </button>
      </div>
    </div>
  )
}

export function BmcBlockEditor({
  blockType,
  blockLabel,
  description,
  items: initialItems,
  additionalItems,
  onSave,
  onAiSuggest,
  aiLoading,
}: BmcBlockEditorProps) {
  const [items, setItems] = useState<BmcItem[]>(initialItems)
  const [showForm, setShowForm] = useState(false)
  const [editIndex, setEditIndex] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')

  // Track the last additionalItems length to detect new injections
  const prevAdditionalRef = useRef<number>(0)
  useEffect(() => {
    if (additionalItems && additionalItems.length > prevAdditionalRef.current) {
      // Merge only the new items (avoid duplicates by title)
      const newItems = additionalItems.slice(prevAdditionalRef.current)
      setItems((prev) => {
        const existingTitles = new Set(prev.map((i) => i.title.toLowerCase()))
        const toAdd = newItems.filter((i) => !existingTitles.has(i.title.toLowerCase()))
        return [...prev, ...toAdd]
      })
    }
    prevAdditionalRef.current = additionalItems?.length ?? 0
  }, [additionalItems])

  function handleAdd() {
    if (!title.trim()) return
    const newItem = { title: title.trim(), description: desc.trim() }
    if (editIndex !== null) {
      const updated = [...items]
      updated[editIndex] = newItem
      setItems(updated)
      setEditIndex(null)
    } else {
      setItems([...items, newItem])
    }
    setTitle('')
    setDesc('')
    setShowForm(false)
  }

  function handleEdit(idx: number) {
    setTitle(items[idx].title)
    setDesc(items[idx].description)
    setEditIndex(idx)
    setShowForm(true)
  }

  function handleDelete(idx: number) {
    setItems(items.filter((_, i) => i !== idx))
  }

  function handleCancelForm() {
    setTitle('')
    setDesc('')
    setEditIndex(null)
    setShowForm(false)
  }

  return (
    <div className="border border-[var(--line)] rounded-xl p-5 bg-[var(--surface-0)] max-w-lg">
      <h3 className="text-sm font-semibold text-[var(--ink)] mb-1">{blockLabel}</h3>
      <p className="text-xs text-[var(--ink-soft)] mb-4">{description}</p>

      {/* Item list */}
      {items.length > 0 && (
        <div className="space-y-2 mb-4">
          {items.map((item, idx) => (
            <ItemCard
              key={idx}
              item={item}
              onEdit={() => handleEdit(idx)}
              onDelete={() => handleDelete(idx)}
            />
          ))}
        </div>
      )}

      {/* Add form */}
      {showForm ? (
        <div className="border border-[var(--line)] rounded-lg p-3 space-y-2 mb-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm text-[var(--ink)] bg-[var(--surface-0)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--line-strong)] transition-colors"
            autoFocus
          />
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description (optional)"
            rows={2}
            className="w-full border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm text-[var(--ink)] bg-[var(--surface-0)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--line-strong)] transition-colors resize-none"
          />
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={handleCancelForm}
              className="text-sm text-[var(--ink-soft)] hover:text-[var(--ink)] px-3 py-1.5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="bg-[var(--ink)] text-[var(--surface-0)] rounded-lg px-3 py-1.5 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              {editIndex !== null ? 'Update' : 'Add'}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 mb-4">
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="text-sm text-[var(--ink-soft)] hover:text-[var(--ink)] border border-[var(--line)] rounded-lg px-3 py-1.5 hover:border-[var(--line-strong)] transition-all"
          >
            + Add item
          </button>
          {onAiSuggest && (
            <button
              type="button"
              onClick={onAiSuggest}
              disabled={aiLoading}
              className={cn(
                'text-sm transition-colors px-2 py-1.5',
                aiLoading
                  ? 'text-[var(--ink-muted)] cursor-wait'
                  : 'text-[var(--ink-soft)] hover:text-[var(--ink)]',
              )}
            >
              {aiLoading ? (
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 border-2 border-[var(--ink-muted)] border-t-transparent rounded-full animate-spin" />
                  Generating...
                </span>
              ) : (
                '✦ AI Suggest'
              )}
            </button>
          )}
        </div>
      )}

      {/* Continue button */}
      <div className="flex justify-end pt-2 border-t border-[var(--line)]">
        <button
          type="button"
          onClick={() => onSave(items)}
          className="bg-[var(--ink)] text-[var(--surface-0)] rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Continue →
        </button>
      </div>
    </div>
  )
}
