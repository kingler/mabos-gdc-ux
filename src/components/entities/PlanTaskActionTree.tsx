import { useState, useMemo } from 'react'
import { ChevronDown, ChevronRight, List, Square, Zap } from 'lucide-react'
import { cn } from '#/lib/utils'
import type { Plan, Task, Action } from '#/lib/types'

interface TaskWithActions extends Task {
  actions?: Action[]
  dependencies?: string[]
}

interface PlanTaskActionTreeProps {
  plan: Plan
  tasks: TaskWithActions[]
  onTaskClick?: (taskId: string) => void
  onActionClick?: (actionId: string) => void
}

export function PlanTaskActionTree({
  plan,
  tasks,
  onTaskClick,
  onActionClick,
}: PlanTaskActionTreeProps) {
  const [expandedPlan, setExpandedPlan] = useState(true)
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(
    () => new Set(tasks.map((t) => t.id)),
  )

  // Group tasks by phase
  const phases = useMemo(() => {
    const phaseMap = new Map<number | null, TaskWithActions[]>()
    for (const task of tasks) {
      const phase = task.phase ?? 0
      if (!phaseMap.has(phase)) phaseMap.set(phase, [])
      phaseMap.get(phase)!.push(task)
    }
    // Sort phases numerically
    const sorted = [...phaseMap.entries()].sort(
      ([a], [b]) => (a ?? 0) - (b ?? 0),
    )
    return sorted
  }, [tasks])

  const totalActions = tasks.reduce(
    (sum, t) => sum + (t.actions?.length ?? 0),
    0,
  )

  function toggleTask(taskId: string) {
    setExpandedTasks((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) {
        next.delete(taskId)
      } else {
        next.add(taskId)
      }
      return next
    })
  }

  return (
    <div className="font-mono text-sm select-none">
      {/* Plan root */}
      <button
        type="button"
        onClick={() => setExpandedPlan((p) => !p)}
        className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-lg hover:bg-[var(--surface-2)] transition-colors"
      >
        {expandedPlan ? (
          <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-soft)] shrink-0" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-soft)] shrink-0" />
        )}
        <span className="inline-flex text-[var(--ink-soft)]"><List className="h-3 w-3" /></span>
        <span className="text-[var(--ink-soft)]">{plan.code}</span>
        <span className="text-[var(--ink)] font-medium truncate">
          {plan.name}
        </span>
      </button>

      {/* Task tree */}
      {expandedPlan && (
        <div className="ml-3 border-l border-[var(--line)]">
          {phases.map(([phase, phaseTasks], phaseIndex) => (
            <div key={phase ?? 'default'}>
              {/* Phase join separator (between phases, not before first) */}
              {phaseIndex > 0 && (
                <div className="flex items-center gap-2 pl-4 py-1">
                  <span className="text-[var(--ink-soft)] text-xs">
                    {'\u251C\u2500\u2500'}
                  </span>
                  <span className="flex-1 border-t border-dashed border-[var(--line)]" />
                  <span className="text-xs text-[var(--ink-soft)] pr-2">
                    join
                  </span>
                  <span className="flex-1 border-t border-dashed border-[var(--line)]" />
                </div>
              )}

              {/* Tasks in this phase */}
              {phaseTasks.map((task, taskIndex) => {
                const isLast =
                  phaseIndex === phases.length - 1 &&
                  taskIndex === phaseTasks.length - 1
                const isTaskExpanded = expandedTasks.has(task.id)
                const modeBadge =
                  task.executionMode === 'concurrent' ? '\u2225' : ''

                return (
                  <div key={task.id}>
                    {/* Task row */}
                    <div className="flex items-center">
                      <span className="text-[var(--line)] pl-1 w-4 text-center text-xs">
                        {isLast ? '\u2514' : '\u251C'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="flex items-center gap-1.5 px-1 py-1 rounded hover:bg-[var(--surface-2)] transition-colors shrink-0"
                      >
                        {isTaskExpanded ? (
                          <ChevronDown className="w-3 h-3 text-[var(--ink-soft)]" />
                        ) : (
                          <ChevronRight className="w-3 h-3 text-[var(--ink-soft)]" />
                        )}
                        <span className="inline-flex text-[var(--ink-soft)]">
                          <Square className="h-3 w-3" />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onTaskClick?.(task.id)}
                        className={cn(
                          'flex items-center gap-1.5 flex-1 min-w-0 px-1 py-1 rounded hover:bg-[var(--surface-2)] transition-colors text-left',
                          onTaskClick && 'cursor-pointer',
                        )}
                      >
                        <span className="text-[var(--ink-soft)] text-xs">
                          {task.code}
                        </span>
                        <span className="text-[var(--ink)] truncate">
                          {task.name}
                        </span>
                        {modeBadge && (
                          <span className="text-[var(--ink-soft)] text-xs shrink-0">
                            {modeBadge}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Actions under task */}
                    {isTaskExpanded &&
                      task.actions &&
                      task.actions.length > 0 && (
                        <div
                          className={cn(
                            'ml-5',
                            !isLast && 'border-l border-[var(--line)]',
                          )}
                        >
                          {task.actions.map((action, actionIndex) => {
                            const isLastAction =
                              actionIndex === task.actions!.length - 1
                            return (
                              <div
                                key={action.id}
                                className="flex items-center"
                              >
                                <span className="text-[var(--line)] pl-1 w-4 text-center text-xs">
                                  {isLastAction ? '\u2514' : '\u251C'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onActionClick?.(action.id)}
                                  className={cn(
                                    'flex items-center gap-1.5 flex-1 min-w-0 px-1 py-0.5 rounded hover:bg-[var(--surface-2)] transition-colors text-left',
                                    onActionClick && 'cursor-pointer',
                                  )}
                                >
                                  <span className="inline-flex text-[var(--ink-soft)] shrink-0">
                                    <Zap className="h-3 w-3" />
                                  </span>
                                  <span className="text-[var(--ink-soft)] text-xs">
                                    ACT
                                  </span>
                                  <span className="text-[var(--ink)] text-xs truncate">
                                    {action.name}
                                  </span>
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      <div className="mt-3 pt-2 border-t border-[var(--line)] text-xs text-[var(--ink-soft)] pl-2">
        {tasks.length} task{tasks.length !== 1 ? 's' : ''} &middot;{' '}
        {totalActions} action{totalActions !== 1 ? 's' : ''} total
      </div>
    </div>
  )
}
