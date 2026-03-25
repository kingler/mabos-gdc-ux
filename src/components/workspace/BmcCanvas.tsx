import { useState } from 'react'
import { X, Plus, Trash2, Loader2 } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useBmcBlocks, useUpdateBmcBlock } from '#/lib/hooks/use-workspace'

type BmcBlockType =
  | 'customer_segments'
  | 'value_propositions'
  | 'channels'
  | 'customer_relationships'
  | 'revenue_streams'
  | 'key_resources'
  | 'key_activities'
  | 'key_partners'
  | 'cost_structure'

interface BmcItem {
  title: string
  description?: string
}

const BLOCK_META: Record<BmcBlockType, { label: string; color: string }> = {
  key_partners: { label: 'Key Partners', color: 'bg-[var(--surface-1)]' },
  key_activities: { label: 'Key Activities', color: 'bg-[var(--surface-1)]' },
  key_resources: { label: 'Key Resources', color: 'bg-[var(--surface-1)]' },
  value_propositions: { label: 'Value Propositions', color: 'bg-[var(--surface-1)]' },
  customer_relationships: { label: 'Customer Relationships', color: 'bg-[var(--surface-1)]' },
  channels: { label: 'Channels', color: 'bg-[var(--surface-1)]' },
  customer_segments: { label: 'Customer Segments', color: 'bg-[var(--surface-1)]' },
  cost_structure: { label: 'Cost Structure', color: 'bg-[var(--surface-1)]' },
  revenue_streams: { label: 'Revenue Streams', color: 'bg-[var(--surface-1)]' },
}

function parseItems(itemsJson: string | null | undefined): BmcItem[] {
  if (!itemsJson) return []
  try {
    const parsed = JSON.parse(itemsJson)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// ─── BMC Cell ───────────────────────────────────────────────────────────────

function BmcCell({
  blockType,
  block,
  className,
  onOpenEdit,
}: {
  blockType: BmcBlockType
  block: { id: string; itemsJson: string } | undefined
  className?: string
  onOpenEdit: (blockType: BmcBlockType, blockId: string, items: BmcItem[]) => void
}) {
  const meta = BLOCK_META[blockType]
  const items = parseItems(block?.itemsJson)

  return (
    <button
      type="button"
      onClick={() => block && onOpenEdit(blockType, block.id, items)}
      className={cn(
        'flex flex-col rounded-lg border border-[var(--line)] p-3 text-left transition-all hover:border-[var(--line-strong)] hover:shadow-sm',
        'bg-[var(--surface-0)]',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[var(--ink)]">{meta.label}</span>
        <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[0.65rem] font-medium text-[var(--ink-muted)]">
          {items.length}
        </span>
      </div>
      <div className="mt-2 flex flex-1 flex-wrap gap-1">
        {items.length === 0 ? (
          <span className="text-xs italic text-[var(--ink-muted)]">Click to add items</span>
        ) : (
          items.slice(0, 6).map((item, i) => (
            <span
              key={i}
              className="inline-block max-w-full truncate rounded bg-[var(--surface-1)] px-2 py-0.5 text-[0.7rem] text-[var(--ink-soft)]"
            >
              {item.title || item.description || 'Item'}
            </span>
          ))
        )}
        {items.length > 6 && (
          <span className="text-[0.7rem] text-[var(--ink-muted)]">+{items.length - 6} more</span>
        )}
      </div>
    </button>
  )
}

// ─── Edit Modal ─────────────────────────────────────────────────────────────

function EditModal({
  blockType,
  blockId,
  initialItems,
  onClose,
}: {
  blockType: BmcBlockType
  blockId: string
  initialItems: BmcItem[]
  onClose: () => void
}) {
  const [items, setItems] = useState<BmcItem[]>(initialItems)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const updateBlock = useUpdateBmcBlock()
  const meta = BLOCK_META[blockType]

  function addItem() {
    if (!newTitle.trim()) return
    setItems((prev) => [...prev, { title: newTitle.trim(), description: newDesc.trim() || undefined }])
    setNewTitle('')
    setNewDesc('')
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSave() {
    await updateBlock.mutateAsync({
      id: blockId,
      itemsJson: JSON.stringify(items),
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-[var(--line)] bg-[var(--surface-0)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <h3 className="text-base font-semibold text-[var(--ink)]">{meta.label}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Items list */}
        <div className="max-h-64 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <p className="text-center text-sm italic text-[var(--ink-muted)]">No items yet</p>
          ) : (
            <ul className="space-y-2">
              {items.map((item, i) => (
                <li
                  key={i}
                  className="group flex items-start gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--ink)]">{item.title}</p>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{item.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeItem(i)}
                    className="shrink-0 rounded p-1 text-[var(--ink-muted)] opacity-0 transition-opacity hover:bg-[var(--surface-3)] hover:text-[var(--ink)] group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Add new item */}
        <div className="border-t border-[var(--line)] px-6 py-4">
          <div className="flex gap-2">
            <div className="flex-1 space-y-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addItem()}
                placeholder="Item title"
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)]"
              />
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addItem()}
                placeholder="Description (optional)"
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-xs text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)]"
              />
            </div>
            <button
              onClick={addItem}
              disabled={!newTitle.trim()}
              className="self-start rounded-lg bg-[var(--surface-2)] p-2 text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--ink)] disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-[var(--line)] px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--surface-2)]"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={updateBlock.isPending}
            className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            {updateBlock.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main Canvas ────────────────────────────────────────────────────────────

export function BmcCanvas({ workspaceId }: { workspaceId: string }) {
  const { data: blocks, isLoading } = useBmcBlocks(workspaceId)
  const [editState, setEditState] = useState<{
    blockType: BmcBlockType
    blockId: string
    items: BmcItem[]
  } | null>(null)

  if (isLoading) {
    return (
      <div className="grid animate-pulse gap-2" style={{ gridTemplateColumns: 'repeat(5, 1fr)', gridTemplateRows: 'repeat(3, minmax(120px, 1fr))' }}>
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="rounded-lg bg-[var(--surface-2)]" />
        ))}
      </div>
    )
  }

  const blockMap = new Map(
    (blocks || []).map((b) => [b.blockType as BmcBlockType, b]),
  )

  function openEdit(blockType: BmcBlockType, blockId: string, items: BmcItem[]) {
    setEditState({ blockType, blockId, items })
  }

  return (
    <div className="space-y-2">
      {/* Classic Osterwalder BMC Grid */}
      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns: 'repeat(10, 1fr)',
          gridTemplateRows: 'repeat(4, minmax(100px, 1fr))',
        }}
      >
        {/* Row 1-2: Key Partners (col 1-2, row 1-4) */}
        <div style={{ gridColumn: '1 / 3', gridRow: '1 / 5' }}>
          <BmcCell
            blockType="key_partners"
            block={blockMap.get('key_partners')}
            className="h-full"
            onOpenEdit={openEdit}
          />
        </div>

        {/* Key Activities (col 3-4, row 1-2) */}
        <div style={{ gridColumn: '3 / 5', gridRow: '1 / 3' }}>
          <BmcCell
            blockType="key_activities"
            block={blockMap.get('key_activities')}
            className="h-full"
            onOpenEdit={openEdit}
          />
        </div>

        {/* Key Resources (col 3-4, row 3-4) */}
        <div style={{ gridColumn: '3 / 5', gridRow: '3 / 5' }}>
          <BmcCell
            blockType="key_resources"
            block={blockMap.get('key_resources')}
            className="h-full"
            onOpenEdit={openEdit}
          />
        </div>

        {/* Value Propositions (col 5-6, row 1-4) */}
        <div style={{ gridColumn: '5 / 7', gridRow: '1 / 5' }}>
          <BmcCell
            blockType="value_propositions"
            block={blockMap.get('value_propositions')}
            className="h-full"
            onOpenEdit={openEdit}
          />
        </div>

        {/* Customer Relationships (col 7-8, row 1-2) */}
        <div style={{ gridColumn: '7 / 9', gridRow: '1 / 3' }}>
          <BmcCell
            blockType="customer_relationships"
            block={blockMap.get('customer_relationships')}
            className="h-full"
            onOpenEdit={openEdit}
          />
        </div>

        {/* Channels (col 7-8, row 3-4) */}
        <div style={{ gridColumn: '7 / 9', gridRow: '3 / 5' }}>
          <BmcCell
            blockType="channels"
            block={blockMap.get('channels')}
            className="h-full"
            onOpenEdit={openEdit}
          />
        </div>

        {/* Customer Segments (col 9-10, row 1-4) */}
        <div style={{ gridColumn: '9 / 11', gridRow: '1 / 5' }}>
          <BmcCell
            blockType="customer_segments"
            block={blockMap.get('customer_segments')}
            className="h-full"
            onOpenEdit={openEdit}
          />
        </div>
      </div>

      {/* Bottom row: Cost Structure + Revenue Streams */}
      <div className="grid grid-cols-2 gap-2">
        <BmcCell
          blockType="cost_structure"
          block={blockMap.get('cost_structure')}
          className="min-h-[100px]"
          onOpenEdit={openEdit}
        />
        <BmcCell
          blockType="revenue_streams"
          block={blockMap.get('revenue_streams')}
          className="min-h-[100px]"
          onOpenEdit={openEdit}
        />
      </div>

      {/* Edit modal */}
      {editState && (
        <EditModal
          blockType={editState.blockType}
          blockId={editState.blockId}
          initialItems={editState.items}
          onClose={() => setEditState(null)}
        />
      )}
    </div>
  )
}
