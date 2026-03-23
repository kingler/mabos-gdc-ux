import { useState } from 'react'
import { Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '#/lib/utils'
import type { Plan, Goal, EntityCardActions } from '#/lib/types'

interface PlanCardProps {
  plan: Plan
  goal?: Goal
  stepCount?: number
  compact?: boolean
  actions?: EntityCardActions
}

export function PlanCard({ plan, goal, stepCount, compact = false, actions }: PlanCardProps) {
  const [expanded, setExpanded] = useState(false)

  const tools = plan.toolsRequired ? plan.toolsRequired.split(',').map((t) => t.trim()) : []

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-strong)] transition-colors">
        <span className="text-[var(--lagoon)] text-sm">{'\u2261'}</span>
        <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{plan.code}</span>
        <span className="text-sm text-[var(--sea-ink)] font-medium flex-1 truncate">
          {plan.name}
        </span>
        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--chip-bg)] text-[var(--sea-ink-soft)] border border-[var(--chip-line)]')}>
          Priority {plan.priority}
        </span>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[var(--lagoon)] text-sm shrink-0">{'\u2261'}</span>
          <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{plan.code}</span>
        </div>
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--chip-bg)] text-[var(--sea-ink-soft)] border border-[var(--chip-line)]">
          Priority {plan.priority}
        </span>
      </div>

      {/* Name */}
      <p className="text-sm font-semibold text-[var(--sea-ink)] leading-snug">
        &ldquo;{plan.name}&rdquo;
      </p>

      {/* Expandable metadata */}
      {expanded && (
        <div className="space-y-3 pt-1">
          {plan.type && <MetaRow label="Type" value={plan.type.toUpperCase().replace('_', ' ')} />}
          {goal && (
            <MetaRow label="Goal" value={`${goal.code} ${goal.statement}`} />
          )}

          {plan.contextCondition && (
            <div className="space-y-1">
              <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider">
                Context Condition
              </span>
              <pre className="text-xs font-mono p-2 rounded-lg bg-[var(--surface-strong)] border border-[var(--line)] text-[var(--sea-ink)] whitespace-pre-wrap">
                {plan.contextCondition}
              </pre>
            </div>
          )}

          <div className="flex items-center gap-4 text-sm text-[var(--sea-ink)]">
            {stepCount !== undefined && (
              <span>{stepCount} step{stepCount !== 1 ? 's' : ''}</span>
            )}
            {plan.estimatedDuration && (
              <span>Est. {plan.estimatedDuration}</span>
            )}
          </div>

          {tools.length > 0 && (
            <div className="flex gap-2 items-center flex-wrap">
              <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider">
                Tools
              </span>
              {tools.map((tool) => (
                <span
                  key={tool}
                  className="text-xs font-mono px-1.5 py-0.5 rounded bg-[var(--chip-bg)] border border-[var(--chip-line)] text-[var(--sea-ink-soft)]"
                >
                  {tool}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 pt-1 border-t border-[var(--line)]">
        {actions?.onEdit && (
          <ActionButton
            label="Edit"
            icon={<Pencil className="w-3.5 h-3.5" />}
            onClick={() => actions.onEdit!(plan.id)}
          />
        )}
        {actions?.onDelete && (
          <ActionButton
            label="Delete"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => actions.onDelete!(plan.id)}
          />
        )}
        <button
          type="button"
          onClick={() => {
            setExpanded((prev) => !prev)
            actions?.onExpand?.(plan.id)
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
