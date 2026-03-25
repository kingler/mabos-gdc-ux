import { useState } from 'react'
import { Pencil, Trash2, ChevronDown, ChevronUp, Zap } from 'lucide-react'
import type { Action, EntityCardActions } from '#/lib/types'

interface ActionCardProps {
  action: Action
  compact?: boolean
  actions?: EntityCardActions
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

  const params = parseParams(action.paramsTemplate)

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] transition-colors">
        <span className="inline-flex text-[var(--ink-soft)]"><Zap className="h-4 w-4" /></span>
        <span className="text-xs font-mono text-[var(--ink-soft)]">{action.code}</span>
        <span className="text-sm text-[var(--ink)] font-medium flex-1 truncate">
          {action.name}
        </span>
        <span className="bg-[var(--surface-2)] text-[var(--ink-soft)] text-xs px-2 py-0.5 rounded-full font-medium">
          {action.type}
        </span>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex text-[var(--ink-soft)] shrink-0"><Zap className="h-4 w-4" /></span>
          <span className="text-xs font-mono text-[var(--ink-soft)]">{action.code}</span>
        </div>
        <span className="bg-[var(--surface-2)] text-[var(--ink-soft)] text-xs px-2 py-0.5 rounded-full font-medium">
          {action.type}
        </span>
      </div>

      {/* Name */}
      <p className="text-sm font-semibold text-[var(--ink)] leading-snug">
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
              <span className="text-xs text-[var(--ink-soft)] uppercase tracking-wider">
                Params
              </span>
              <div className="space-y-0.5 pl-2">
                {Object.entries(params).map(([key, value]) => (
                  <div key={key} className="text-xs font-mono text-[var(--ink)]">
                    <span className="text-[var(--ink-soft)]">{key}:</span> {value}
                  </div>
                ))}
              </div>
            </div>
          )}

          {action.outputKey && (
            <div className="text-sm text-[var(--ink)]">
              <span className="text-xs text-[var(--ink-soft)] uppercase tracking-wider mr-2">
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
