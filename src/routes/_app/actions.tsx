import { useState, useMemo, useCallback } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useActions, useDeleteAction } from '#/lib/hooks/use-actions'
import { useTasks } from '#/lib/hooks/use-tasks'
import { ActionCard } from '#/components/entities/ActionCard'
import { ErrorBoundary } from '#/components/shared/ErrorBoundary'
import { SkeletonList } from '#/components/shared/Skeleton'
import { useKeyboardNav } from '#/lib/hooks/use-keyboard-nav'
import type { Action } from '#/lib/types'

export const Route = createFileRoute('/_app/actions')({
  component: ActionsPage,
})

function ActionsPage() {
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null)
  const [taskFilter, setTaskFilter] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [toolFilter, setToolFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  // Queries
  const { data: tasks } = useTasks()
  const { data: actions, isLoading } = useActions({
    taskId: taskFilter || undefined,
    type: typeFilter || undefined,
    tool: toolFilter || undefined,
    status: statusFilter || undefined,
  })
  const deleteAction = useDeleteAction()

  const selectedAction = useMemo(
    () => actions?.find((a: Action) => a.id === selectedActionId) ?? null,
    [actions, selectedActionId],
  )

  // Collect unique tools for the filter dropdown
  const tools = useMemo(() => {
    if (!actions) return []
    const toolSet = new Set<string>()
    for (const a of actions) {
      if (a.tool) toolSet.add(a.tool)
    }
    return [...toolSet].sort()
  }, [actions])

  // Parse params for expanded display
  const parsedParams = useMemo(() => {
    if (!selectedAction?.paramsTemplate) return null
    try {
      const parsed: unknown = JSON.parse(selectedAction.paramsTemplate)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
      return null
    } catch {
      return null
    }
  }, [selectedAction])

  function handleDelete(id: string) {
    if (confirm('Delete this action?')) {
      deleteAction.mutate(id)
      if (selectedActionId === id) setSelectedActionId(null)
    }
  }

  // Keyboard navigation
  const [kbIndex, setKbIndex] = useState(-1)

  const handleKbConfirm = useCallback(
    (action: Action) => {
      setSelectedActionId(action.id)
    },
    [],
  )

  const { containerRef: actionListRef } = useKeyboardNav({
    items: actions ?? [],
    selectedIndex: kbIndex,
    onSelect: setKbIndex,
    onConfirm: handleKbConfirm,
    enabled: !!actions && actions.length > 0,
  })

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* ── Left panel ── */}
      <div className="w-full md:w-[350px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--line)] flex flex-col bg-[var(--surface-1)]">
        {/* Filter bar */}
        <div className="p-3 space-y-2 border-b border-[var(--line)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Actions
            </h2>
            <button
              type="button"
              className="flex items-center gap-1 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] px-2 py-1 rounded-md hover:bg-[var(--surface-2)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New Action
            </button>
          </div>

          {/* Task filter */}
          <select
            value={taskFilter}
            onChange={(e) => setTaskFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface-1)] text-[var(--ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            <option value="">All Tasks</option>
            {tasks?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} {t.name}
              </option>
            ))}
          </select>

          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface-1)] text-[var(--ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            <option value="">All Types</option>
            <option value="api_call">API Call</option>
            <option value="compute">Compute</option>
            <option value="transform">Transform</option>
            <option value="store">Store</option>
          </select>

          {/* Tool filter */}
          <select
            value={toolFilter}
            onChange={(e) => setToolFilter(e.target.value)}
            className="w-full text-xs rounded-lg border border-[var(--line)] bg-[var(--surface-1)] text-[var(--ink)] px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          >
            <option value="">All Tools</option>
            {tools.map((tool) => (
              <option key={tool} value={tool}>
                {tool}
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
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {/* Action list */}
        <div ref={actionListRef} tabIndex={0} className="flex-1 overflow-y-auto p-3 space-y-2 focus:outline-none">
          {isLoading && (
            <SkeletonList count={6} />
          )}
          {!isLoading && (!actions || actions.length === 0) && (
            <div className="text-sm text-[var(--ink-soft)] py-6 text-center rounded-xl border border-dashed border-[var(--line)]">
              No actions found.
            </div>
          )}
          {actions?.map((action: Action, i: number) => (
            <button
              key={action.id}
              type="button"
              data-kb-item
              onClick={() => setSelectedActionId(action.id)}
              className={cn(
                'w-full text-left rounded-lg transition-colors',
                selectedActionId === action.id
                  ? 'ring-2 ring-[var(--accent)] ring-offset-1'
                  : '',
                kbIndex === i && selectedActionId !== action.id
                  ? 'bg-[var(--surface-2)]'
                  : '',
              )}
            >
              <ActionCard action={action} compact />
            </button>
          ))}
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-y-auto p-6">
        <ErrorBoundary>
        {!selectedAction ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-[var(--ink-soft)]">
              <p className="text-lg font-medium">No action selected</p>
              <p className="text-sm mt-1">
                Select an action from the list to view details.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl space-y-6">
            {/* Expanded action card */}
            <ActionCard
              action={selectedAction}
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
                Edit Action
              </button>
              <button
                type="button"
                onClick={() => handleDelete(selectedAction.id)}
                className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-600 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Action
              </button>
            </div>

            {/* Full params display */}
            {parsedParams && Object.keys(parsedParams).length > 0 && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
                <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">
                  Parameters
                </h3>
                <pre className="text-xs font-mono p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] whitespace-pre-wrap overflow-x-auto">
                  {JSON.stringify(parsedParams, null, 2)}
                </pre>
              </div>
            )}

            {/* Output key */}
            {selectedAction.outputKey && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
                <h3 className="text-sm font-semibold text-[var(--ink)] mb-2">
                  Output
                </h3>
                <div className="text-sm font-mono text-[var(--ink)]">
                  {'\u2192'} {selectedAction.outputKey}
                </div>
              </div>
            )}
          </div>
        )}
        </ErrorBoundary>
      </div>
    </div>
  )
}
