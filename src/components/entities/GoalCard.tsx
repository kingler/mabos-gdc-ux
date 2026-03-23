import { useState } from 'react'
import { Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '#/lib/utils'
import type { Goal, Category, EntityCardActions, Priority } from '#/lib/types'

interface GoalCardProps {
  goal: Goal
  category?: Category
  compact?: boolean
  actions?: EntityCardActions
}

const priorityStyles: Record<Priority, string> = {
  critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
}

function PriorityBadge({ priority }: { priority: string }) {
  const style = priorityStyles[priority as Priority] ?? priorityStyles.medium
  return (
    <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', style)}>
      {priority}
    </span>
  )
}

export function GoalCard({ goal, category, compact = false, actions }: GoalCardProps) {
  const [expanded, setExpanded] = useState(false)

  const typeIcon = goal.type === 'maintain' ? '\u25C6' : '\u25CF'

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-strong)] transition-colors">
        <span className="text-[var(--lagoon)] text-sm">{typeIcon}</span>
        <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{goal.code}</span>
        <span className="text-sm text-[var(--sea-ink)] font-medium flex-1 truncate">
          {goal.statement}
        </span>
        <PriorityBadge priority={goal.priority} />
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[var(--lagoon)] text-sm shrink-0">{typeIcon}</span>
          <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{goal.code}</span>
        </div>
        <PriorityBadge priority={goal.priority} />
      </div>

      {/* Statement */}
      <p className="text-sm font-semibold text-[var(--sea-ink)] leading-snug">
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
          className="ml-auto flex items-center gap-1 text-xs text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-strong)] transition-colors"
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
      <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider shrink-0 w-20">
        {label}
      </span>
      <span className="text-sm text-[var(--sea-ink)]">{value}</span>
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
      className="flex items-center gap-1 text-xs text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-strong)] transition-colors"
    >
      {icon}
      {label}
    </button>
  )
}
