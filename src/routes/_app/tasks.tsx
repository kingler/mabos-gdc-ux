import { useState, useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { useTasks, useTask, useDeleteTask } from '#/lib/hooks/use-tasks'
import { useActions } from '#/lib/hooks/use-actions'
import { usePlans } from '#/lib/hooks/use-plans'
import { TaskCard } from '#/components/entities/TaskCard'
import { ActionCard } from '#/components/entities/ActionCard'
import type { Task } from '#/lib/types'

export const Route = createFileRoute('/_app/tasks')({
  component: TasksPage,
})

function TasksPage() {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [planFilter, setPlanFilter] = useState<string>('')
  const [agentFilter, setAgentFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  // Queries
  const { data: plans } = usePlans()
  const { data: tasks, isLoading } = useTasks({
    planId: planFilter || undefined,
    agentType: agentFilter || undefined,
    status: statusFilter || undefined,
  })
  const { data: selectedTaskDetail } = useTask(selectedTaskId)
  const { data: taskActions } = useActions(
    selectedTaskId ? { taskId: selectedTaskId } : undefined,
  )
  const deleteTask = useDeleteTask()

  const selectedTask = useMemo(
    () => tasks?.find((t: Task) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  // Collect unique agent types for the filter dropdown
  const agentTypes = useMemo(() => {
    if (!tasks) return []
    const types = new Set<string>()
    for (const t of tasks) {
      if (t.agentType) types.add(t.agentType)
    }
    return [...types].sort()
  }, [tasks])

  function handleDelete(id: string) {
    if (confirm('Delete this task and all related actions?')) {
      deleteTask.mutate(id)
      if (selectedTaskId === id) setSelectedTaskId(null)
    }
  }

  return (
    <div className="flex h-full">
      {/* ── Left panel ── */}
      <div className="w-[350px] shrink-0 border-r border-[var(--line)] flex flex-col bg-[var(--surface)]">
        {/* Filter bar */}
        <div className="p-3 space-y-2 border-b border-[var(--line)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--sea-ink)]">
              Tasks
            </h2>
            <button
              type="button"
              className="flex items-center gap-1 text-xs font-medium text-[var(--lagoon-deep)] hover:text-[var(--lagoon)] px-2 py-1 rounded-md hover:bg-[var(--surface-strong)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New Task
            </button>
          </div>

          {/* Plan filter */}
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--sea-ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--lagoon)]"
          >
            <option value="">All Plans</option>
            {plans?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} {p.name}
              </option>
            ))}
          </select>

          {/* Agent type filter */}
          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--sea-ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--lagoon)]"
          >
            <option value="">All Agent Types</option>
            {agentTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--sea-ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--lagoon)]"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {/* Task list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {isLoading && (
            <div className="text-sm text-[var(--sea-ink-soft)] py-6 text-center">
              Loading tasks...
            </div>
          )}
          {!isLoading && (!tasks || tasks.length === 0) && (
            <div className="text-sm text-[var(--sea-ink-soft)] py-6 text-center rounded-xl border border-dashed border-[var(--line)]">
              No tasks found.
            </div>
          )}
          {tasks?.map((task: Task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => setSelectedTaskId(task.id)}
              className={`w-full text-left rounded-lg transition-colors ${
                selectedTaskId === task.id
                  ? 'ring-2 ring-[var(--lagoon)] ring-offset-1'
                  : ''
              }`}
            >
              <TaskCard task={task} compact />
            </button>
          ))}
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto p-6">
        {!selectedTask ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-[var(--sea-ink-soft)]">
              <p className="text-lg font-medium">No task selected</p>
              <p className="text-sm mt-1">
                Select a task from the list to view details.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl space-y-6">
            {/* Expanded task card */}
            <TaskCard
              task={selectedTask}
              dependencies={selectedTaskDetail?.dependencies?.map(
                (d) => d.dependsOnTaskId,
              )}
              actionCount={taskActions?.length}
              actions={{
                onEdit: () => {},
                onDelete: handleDelete,
              }}
            />

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-strong)] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Task
              </button>
              <button
                type="button"
                onClick={() => handleDelete(selectedTask.id)}
                className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-600 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Task
              </button>
            </div>

            {/* Dependencies section */}
            {selectedTaskDetail?.dependencies &&
              selectedTaskDetail.dependencies.length > 0 && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--sea-ink)] mb-2">
                    Dependencies
                  </h3>
                  <div className="space-y-1">
                    {selectedTaskDetail.dependencies.map((dep) => (
                      <div
                        key={dep.dependsOnTaskId}
                        className="text-sm font-mono text-[var(--sea-ink)] pl-2"
                      >
                        {'\u21B3'} {dep.dependsOnTaskId}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Actions list */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <h3 className="text-sm font-semibold text-[var(--sea-ink)] mb-3">
                Actions ({taskActions?.length ?? 0})
              </h3>
              {!taskActions || taskActions.length === 0 ? (
                <div className="text-sm text-[var(--sea-ink-soft)] py-4 text-center rounded-lg border border-dashed border-[var(--line)]">
                  No actions for this task.
                </div>
              ) : (
                <div className="space-y-2">
                  {taskActions.map((action) => (
                    <ActionCard key={action.id} action={action} compact />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
