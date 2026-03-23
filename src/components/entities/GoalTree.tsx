import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Pencil,
  Plus,
} from 'lucide-react'
import { cn } from '#/lib/utils'
import type { Goal, Obstacle } from '#/lib/types'

interface GoalTreeProps {
  rootGoal: Goal
  childGoals: Goal[]
  obstacles?: Obstacle[]
  onAddSubGoal?: (parentId: string) => void
  onEditTree?: () => void
  onGoalClick?: (goalId: string) => void
}

const priorityAbbr: Record<string, string> = {
  critical: 'crit',
  high: 'high',
  medium: 'med',
  low: 'low',
}

const priorityColor: Record<string, string> = {
  critical: 'text-red-600 dark:text-red-400',
  high: 'text-orange-600 dark:text-orange-400',
  medium: 'text-yellow-600 dark:text-yellow-400',
  low: 'text-green-600 dark:text-green-400',
}

export function GoalTree({
  rootGoal,
  childGoals,
  obstacles = [],
  onAddSubGoal,
  onEditTree,
  onGoalClick,
}: GoalTreeProps) {
  const [expanded, setExpanded] = useState(true)

  const refinementType = rootGoal.refinementType?.toUpperCase() ?? 'AND'
  const typeIcon = rootGoal.type === 'maintain' ? '\u25C6' : '\u25CF'

  // Compute softgoals from child goal metadata (strategicAlignment with numeric values)
  const softgoals: { label: string; value: string }[] = []
  for (const child of childGoals) {
    if (child.strategicAlignment) {
      // Try to parse "Label: value" format
      const parts = child.strategicAlignment.split(':')
      if (parts.length === 2) {
        const existing = softgoals.find(
          (s) => s.label === parts[0]!.trim(),
        )
        if (!existing) {
          softgoals.push({
            label: parts[0]!.trim(),
            value: parts[1]!.trim(),
          })
        }
      }
    }
  }

  const hasObstacles = obstacles.length > 0
  const hasSoftgoals = softgoals.length > 0
  const hasChildren = childGoals.length > 0

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 font-mono text-sm">
      {/* Root goal row */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-2 w-full text-left group cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-[var(--sea-ink-soft)] shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-[var(--sea-ink-soft)] shrink-0" />
        )}
        <span className="text-[var(--lagoon)]">{typeIcon}</span>
        <span className="text-xs text-[var(--sea-ink-soft)]">{rootGoal.code}</span>
        <span
          className="font-semibold text-[var(--sea-ink)] truncate flex-1 group-hover:text-[var(--lagoon-deep)] transition-colors font-sans"
        >
          {rootGoal.statement}
        </span>
        <span
          className={cn(
            'text-xs font-medium shrink-0',
            priorityColor[rootGoal.priority] ?? 'text-[var(--sea-ink-soft)]',
          )}
        >
          {priorityAbbr[rootGoal.priority] ?? rootGoal.priority}
        </span>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="ml-5 mt-2 border-l-2 border-[var(--line)] pl-4 space-y-1">
          {/* Refinement type label */}
          {hasChildren && (
            <div className="text-xs text-[var(--sea-ink-soft)] uppercase tracking-wider font-sans font-semibold py-1">
              {refinementType}
            </div>
          )}

          {/* Child goals */}
          {childGoals.map((child, i) => {
            const isLast = i === childGoals.length - 1 && !hasObstacles && !hasSoftgoals
            const childTypeIcon = child.type === 'maintain' ? '\u25C6' : '\u25CF'
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => onGoalClick?.(child.id)}
                className="flex items-center gap-2 w-full text-left py-1 px-2 -ml-2 rounded-md hover:bg-[var(--surface-strong)] transition-colors cursor-pointer group"
              >
                <span className="text-[var(--sea-ink-soft)] text-xs shrink-0 w-4 text-center">
                  {isLast ? '\u2514' : '\u251C'}
                </span>
                <span className="text-[var(--lagoon)]">{childTypeIcon}</span>
                <span className="text-xs text-[var(--sea-ink-soft)]">{child.code}</span>
                <span className="text-[var(--sea-ink)] truncate flex-1 group-hover:text-[var(--lagoon-deep)] transition-colors font-sans">
                  {child.statement}
                </span>
                <span
                  className={cn(
                    'text-xs font-medium shrink-0',
                    priorityColor[child.priority] ?? 'text-[var(--sea-ink-soft)]',
                  )}
                >
                  {priorityAbbr[child.priority] ?? child.priority}
                </span>
              </button>
            )
          })}

          {/* Obstacles section */}
          {hasObstacles && (
            <div className="pt-2">
              <div className="text-xs text-[var(--sea-ink-soft)] font-sans font-semibold mb-1 flex items-center gap-1">
                <span className="w-4 text-center text-[var(--sea-ink-soft)]">
                  {hasSoftgoals ? '\u251C' : '\u2514'}
                </span>
                Obstacles ({obstacles.length})
              </div>
              {obstacles.map((obs) => (
                <div
                  key={obs.id}
                  className="flex items-start gap-2 py-0.5 ml-5 text-[var(--sea-ink-soft)] font-sans"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                  <span className="text-sm">{obs.description}</span>
                </div>
              ))}
            </div>
          )}

          {/* Softgoals section */}
          {hasSoftgoals && (
            <div className="pt-2">
              <div className="text-xs text-[var(--sea-ink-soft)] font-sans font-semibold mb-1 flex items-center gap-1">
                <span className="w-4 text-center text-[var(--sea-ink-soft)]">{'\u2514'}</span>
                Softgoals
              </div>
              {softgoals.map((sg) => (
                <div
                  key={sg.label}
                  className="flex items-center gap-2 py-0.5 ml-5 text-sm font-sans"
                >
                  <span className="text-[var(--sea-ink-soft)]">{sg.label}:</span>
                  <span className="text-[var(--sea-ink)]">{sg.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--line)]">
        {onEditTree && (
          <button
            type="button"
            onClick={onEditTree}
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-strong)] transition-colors cursor-pointer font-sans"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit tree
          </button>
        )}
        {onAddSubGoal && (
          <button
            type="button"
            onClick={() => onAddSubGoal(rootGoal.id)}
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--lagoon-deep)] hover:text-[var(--lagoon)] px-2 py-1 rounded-md hover:bg-[var(--surface-strong)] transition-colors cursor-pointer font-sans"
          >
            <Plus className="w-3.5 h-3.5" />
            Add sub-goal
          </button>
        )}
      </div>
    </div>
  )
}
