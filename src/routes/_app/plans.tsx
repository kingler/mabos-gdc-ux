import { useState, useMemo, useCallback } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { cn } from '#/lib/utils'
import { usePlans, useDeletePlan } from '#/lib/hooks/use-plans'
import { useTasks } from '#/lib/hooks/use-tasks'
import { useActions } from '#/lib/hooks/use-actions'
import { useGoals } from '#/lib/hooks/use-goals'
import { PlanCard } from '#/components/entities/PlanCard'
import { PlanTaskActionTree } from '#/components/entities/PlanTaskActionTree'
import { ErrorBoundary } from '#/components/shared/ErrorBoundary'
import { SkeletonList } from '#/components/shared/Skeleton'
import { useKeyboardNav } from '#/lib/hooks/use-keyboard-nav'
import type { Plan } from '#/lib/types'

export const Route = createFileRoute('/_app/plans')({
  component: PlansPage,
})

function PlansPage() {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [goalFilter, setGoalFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  // Queries
  const { data: goals } = useGoals()
  const { data: plans, isLoading } = usePlans({
    goalId: goalFilter || undefined,
    status: statusFilter || undefined,
  })
  const deletePlan = useDeletePlan()

  const selectedPlan = useMemo(
    () => plans?.find((p: Plan) => p.id === selectedPlanId) ?? null,
    [plans, selectedPlanId],
  )

  // Fetch tasks and actions for the selected plan
  const { data: planTasks } = useTasks(
    selectedPlan ? { planId: selectedPlan.id } : undefined,
  )
  const { data: allActions } = useActions()

  // Build tasks with nested actions for the tree
  const tasksWithActions = useMemo(() => {
    if (!planTasks || !allActions) return []
    return planTasks.map((task) => ({
      ...task,
      actions: allActions.filter((a) => a.taskId === task.id),
    }))
  }, [planTasks, allActions])

  const selectedGoal = useMemo(
    () => goals?.find((g) => g.id === selectedPlan?.goalId) ?? undefined,
    [goals, selectedPlan],
  )

  function handleDelete(id: string) {
    if (confirm('Delete this plan and all related tasks?')) {
      deletePlan.mutate(id)
      if (selectedPlanId === id) setSelectedPlanId(null)
    }
  }

  // Keyboard navigation
  const [kbIndex, setKbIndex] = useState(-1)

  const handleKbConfirm = useCallback(
    (plan: Plan) => {
      setSelectedPlanId(plan.id)
    },
    [],
  )

  const { containerRef: planListRef } = useKeyboardNav({
    items: plans ?? [],
    selectedIndex: kbIndex,
    onSelect: setKbIndex,
    onConfirm: handleKbConfirm,
    enabled: !!plans && plans.length > 0,
  })

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* ── Left panel ── */}
      <div className="w-full md:w-[350px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--line)] flex flex-col bg-[var(--surface-1)]">
        {/* Filter bar */}
        <div className="p-3 space-y-2 border-b border-[var(--line)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Plans
            </h2>
            <button
              type="button"
              className="flex items-center gap-1 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-2)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New Plan
            </button>
          </div>

          {/* Goal filter */}
          <select
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface-1)] text-[var(--ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            <option value="">All Goals</option>
            {goals?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.code} {g.statement}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface-1)] text-[var(--ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {/* Plan list */}
        <div ref={planListRef} tabIndex={0} className="flex-1 overflow-y-auto p-3 space-y-2 focus:outline-none">
          {isLoading && (
            <SkeletonList count={6} />
          )}
          {!isLoading && (!plans || plans.length === 0) && (
            <div className="text-sm text-[var(--ink-soft)] py-6 text-center rounded-xl border border-dashed border-[var(--line)]">
              No plans found.
            </div>
          )}
          {plans?.map((plan: Plan, i: number) => (
            <button
              key={plan.id}
              type="button"
              data-kb-item
              onClick={() => setSelectedPlanId(plan.id)}
              className={cn(
                'w-full text-left rounded-lg transition-colors',
                selectedPlanId === plan.id
                  ? 'ring-2 ring-[var(--accent)] ring-offset-1'
                  : '',
                kbIndex === i && selectedPlanId !== plan.id
                  ? 'bg-[var(--surface-2)]'
                  : '',
              )}
            >
              <PlanCard plan={plan} compact />
            </button>
          ))}
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto p-6">
        <ErrorBoundary>
        {!selectedPlan ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-[var(--ink-soft)]">
              <p className="text-lg font-medium">No plan selected</p>
              <p className="text-sm mt-1">
                Select a plan from the list to view details.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl space-y-6">
            {/* Expanded plan card */}
            <PlanCard
              plan={selectedPlan}
              goal={selectedGoal}
              stepCount={planTasks?.length}
              actions={{
                onEdit: () => {},
                onDelete: handleDelete,
              }}
            />

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-2)] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Plan
              </button>
              <button
                type="button"
                onClick={() => handleDelete(selectedPlan.id)}
                className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-600 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Plan
              </button>
            </div>

            {/* Hierarchy tree */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
              <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">
                Plan Hierarchy
              </h3>
              <PlanTaskActionTree
                plan={selectedPlan}
                tasks={tasksWithActions}
                onTaskClick={(taskId) =>
                  console.log('Navigate to task:', taskId)
                }
                onActionClick={(actionId) =>
                  console.log('Navigate to action:', actionId)
                }
              />
            </div>
          </div>
        )}
        </ErrorBoundary>
      </div>
    </div>
  )
}
