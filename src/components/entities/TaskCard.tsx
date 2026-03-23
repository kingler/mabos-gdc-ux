import { useState } from 'react'
import { Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import type { Task, EntityCardActions } from '#/lib/types'

interface TaskCardProps {
  task: Task
  dependencies?: string[]
  inputs?: string[]
  outputs?: string[]
  actionCount?: number
  compact?: boolean
  actions?: EntityCardActions
}

export function TaskCard({
  task,
  dependencies,
  inputs,
  outputs,
  actionCount,
  compact = false,
  actions,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false)

  const modeBadge = task.executionMode === 'concurrent' ? '\u2225conc' : '\u2192seq'

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-strong)] transition-colors">
        <span className="text-[var(--lagoon)] text-sm">{'\u2610'}</span>
        <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{task.code}</span>
        <span className="text-sm text-[var(--sea-ink)] font-medium flex-1 truncate">
          {task.name}
        </span>
        <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{modeBadge}</span>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[var(--lagoon)] text-sm shrink-0">{'\u2610'}</span>
          <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{task.code}</span>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[var(--chip-bg)] text-[var(--sea-ink-soft)] border border-[var(--chip-line)]">
          {modeBadge}
        </span>
      </div>

      {/* Name */}
      <p className="text-sm font-semibold text-[var(--sea-ink)] leading-snug">
        &ldquo;{task.name}&rdquo;
      </p>

      {/* Expandable metadata */}
      {expanded && (
        <div className="space-y-3 pt-1">
          {task.agentType && <MetaRow label="Agent" value={task.agentType} />}
          {task.estimatedDuration && (
            <MetaRow label="Duration" value={`~${task.estimatedDuration}`} />
          )}
          {task.phase !== null && task.phase !== undefined && (
            <MetaRow label="Phase" value={String(task.phase)} />
          )}

          {dependencies && dependencies.length > 0 && (
            <div className="space-y-1">
              <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider">
                Depends on
              </span>
              <div className="space-y-0.5 pl-2">
                {dependencies.map((dep) => (
                  <div key={dep} className="text-sm text-[var(--sea-ink)] font-mono">
                    {'\u21B3'} {dep}
                  </div>
                ))}
              </div>
            </div>
          )}

          {((inputs && inputs.length > 0) || (outputs && outputs.length > 0)) && (
            <div className="space-y-1">
              {inputs && inputs.length > 0 && (
                <div className="text-sm text-[var(--sea-ink)]">
                  <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider mr-2">In:</span>
                  <span className="font-mono text-xs">{inputs.join(', ')}</span>
                </div>
              )}
              {outputs && outputs.length > 0 && (
                <div className="text-sm text-[var(--sea-ink)]">
                  <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider mr-2">Out:</span>
                  <span className="font-mono text-xs">{outputs.join(', ')}</span>
                </div>
              )}
            </div>
          )}

          {actionCount !== undefined && (
            <div className="text-sm text-[var(--sea-ink-soft)]">
              {actionCount} action{actionCount !== 1 ? 's' : ''}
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
            onClick={() => actions.onEdit!(task.id)}
          />
        )}
        {actions?.onDelete && (
          <ActionButton
            label="Delete"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => actions.onDelete!(task.id)}
          />
        )}
        <button
          type="button"
          onClick={() => {
            setExpanded((prev) => !prev)
            actions?.onExpand?.(task.id)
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
