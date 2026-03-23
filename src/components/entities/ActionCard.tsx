import { useState } from 'react'
import { Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '#/lib/utils'
import type { Action, EntityCardActions, ActionType } from '#/lib/types'

interface ActionCardProps {
  action: Action
  compact?: boolean
  actions?: EntityCardActions
}

const actionTypeStyles: Record<ActionType, string> = {
  api_call: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  compute: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  transform: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  store: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
}

function parseParams(paramsTemplate: string | null): Record<string, string> {
  if (!paramsTemplate) return {}
  try {
    const parsed: unknown = JSON.parse(paramsTemplate)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const result: Record<string, string> = {}
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        result[key] = String(value)
      }
      return result
    }
    return {}
  } catch {
    return {}
  }
}

export function ActionCard({ action, compact = false, actions: cardActions }: ActionCardProps) {
  const [expanded, setExpanded] = useState(false)

  const typeStyle = actionTypeStyles[action.type as ActionType] ?? actionTypeStyles.compute
  const params = parseParams(action.paramsTemplate)

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-strong)] transition-colors">
        <span className="text-[var(--lagoon)] text-sm">{'\u26A1'}</span>
        <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{action.code}</span>
        <span className="text-sm text-[var(--sea-ink)] font-medium flex-1 truncate">
          {action.name}
        </span>
        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', typeStyle)}>
          {action.type}
        </span>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[var(--lagoon)] text-sm shrink-0">{'\u26A1'}</span>
          <span className="text-xs font-mono text-[var(--sea-ink-soft)]">{action.code}</span>
        </div>
        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', typeStyle)}>
          {action.type}
        </span>
      </div>

      {/* Name */}
      <p className="text-sm font-semibold text-[var(--sea-ink)] leading-snug">
        &ldquo;{action.name}&rdquo;
      </p>

      {/* Expandable metadata */}
      {expanded && (
        <div className="space-y-3 pt-1">
          {action.tool && <MetaRow label="Tool" value={action.tool} />}
          {action.estimatedDuration && (
            <MetaRow label="Duration" value={`~${action.estimatedDuration}`} />
          )}
          <MetaRow
            label="Idempotent"
            value={action.isIdempotent ? '\u2713' : '\u2717'}
          />

          {Object.keys(params).length > 0 && (
            <div className="space-y-1">
              <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider">
                Params
              </span>
              <div className="space-y-0.5 pl-2">
                {Object.entries(params).map(([key, value]) => (
                  <div key={key} className="text-xs font-mono text-[var(--sea-ink)]">
                    <span className="text-[var(--sea-ink-soft)]">{key}:</span> {value}
                  </div>
                ))}
              </div>
            </div>
          )}

          {action.outputKey && (
            <div className="text-sm text-[var(--sea-ink)]">
              <span className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider mr-2">
                Output
              </span>
              <span className="font-mono text-xs">{'\u2192'} {action.outputKey}</span>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 pt-1 border-t border-[var(--line)]">
        {cardActions?.onEdit && (
          <ActionButton
            label="Edit"
            icon={<Pencil className="w-3.5 h-3.5" />}
            onClick={() => cardActions.onEdit!(action.id)}
          />
        )}
        {cardActions?.onDelete && (
          <ActionButton
            label="Delete"
            icon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={() => cardActions.onDelete!(action.id)}
          />
        )}
        <button
          type="button"
          onClick={() => {
            setExpanded((prev) => !prev)
            cardActions?.onExpand?.(action.id)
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
