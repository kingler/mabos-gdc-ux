import { useState } from 'react'
import { Pencil, Trash2, ChevronDown, ChevronUp, Circle, Diamond } from 'lucide-react'
import type { Goal, Category, EntityCardActions } from '#/lib/types'

interface GoalCardProps {
  goal: Goal
  category?: Category
  compact?: boolean
  actions?: EntityCardActions
}

function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className="bg-[var(--surface-2)] text-[var(--ink-soft)] text-xs px-2 py-0.5 rounded-full font-medium">
      {priority}
    </span>
  )
}

export function GoalCard({ goal, category, compact = false, actions }: GoalCardProps) {
  const [expanded, setExpanded] = useState(false)

  const TypeIcon = goal.type === 'maintain'
    ? () => <Diamond className="h-3 w-3 fill-current text-[var(--ink-soft)]" />
    : () => <Circle className="h-3 w-3 fill-current text-[var(--ink-soft)]" />

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] transition-colors">
        <span className="inline-flex text-[var(--ink-soft)]"><TypeIcon /></span>
        <span className="text-xs font-mono text-[var(--ink-soft)]">{goal.code}</span>
        <span className="text-sm text-[var(--ink)] font-medium flex-1 truncate">
          {goal.statement}
        </span>
        <PriorityBadge priority={goal.priority} />
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex text-[var(--ink-soft)] shrink-0"><TypeIcon /></span>
          <span className="text-xs font-mono text-[var(--ink-soft)]">{goal.code}</span>
        </div>
        <PriorityBadge priority={goal.priority} />
      </div>

      {/* Statement */}
      <p className="text-sm font-semibold text-[var(--ink)] leading-snug">
        {goal.statement}
      </p>

      {/* Expandable metadata */}
      {expanded && (
        <div className="space-y-2 pt-1">
          <MetaRow label="Type" value={goal.type.toUpperCase()} />
          {goal.kpiMetric && <MetaRow label="KPI" value={goal.kpiMetric} />}
          {goal.kpiTarget && <MetaRow label="Target" value={goal.kpiTarget} />}
          {goal.timeframe && <MetaRow label="Timeframe" value={goal.timeframe} />}
          {category && (
            <MetaRow label="Category" value={`${category.name} (${category.code})`} />
          )}
          {goal.strategicAlignment && (
            <MetaRow label="Alignment" value={goal.strategicAlignment} />
          )}
          {goal.achievementCondition && (
            <MetaRow label="Achievement" value={goal.achievementCondition} />
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 pt-1 border-t border-[var(--line)]">
        {actions?.onEdit && (
          <ActionButton
            label="Edit"
            icon={<Pencil className="w-3.5 h-3.5" />}
            onClick={() => actions.onEdit!(goal.id)}
          />
        )}
        {actions?.onDelete && (
          <ActionButton
            label="Delete"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => actions.onDelete!(goal.id)}
          />
        )}
        <button
          type="button"
          onClick={() => {
            setExpanded((prev) => !prev)
            actions?.onExpand?.(goal.id)
          }}
          className="ml-auto flex items-center gap-1 text-xs text-[var(--ink-soft)] hover:text-[var(--ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-2)] transition-colors"
        >
          {expanded ? (
            <>
              Collapse <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Expand <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  )
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-xs text-[var(--ink-soft)] uppercase tracking-wider shrink-0 w-20">
        {label}
      </span>
      <span className="text-sm text-[var(--ink)]">{value}</span>
    </div>
  )
}

function ActionButton({
  label,
  icon,
  onClick,
}: {
  label: string
  icon: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 text-xs text-[var(--ink-soft)] hover:text-[var(--ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-2)] transition-colors"
    >
      {icon}
      {label}
    </button>
  )
}
