import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { ChatComponent } from '#/server/db/schema'
import { getGoal } from '#/server/functions/goals'
import { getGoals } from '#/server/functions/goals'
import { getPlan } from '#/server/functions/plans'
import { getPlans } from '#/server/functions/plans'
import { getTask } from '#/server/functions/tasks'
import { getTasks } from '#/server/functions/tasks'
import { getAction } from '#/server/functions/actions'
import { getActions } from '#/server/functions/actions'
import { updateGoal, deleteGoal } from '#/server/functions/goals'
import { updatePlan, deletePlan } from '#/server/functions/plans'
import { updateTask, deleteTask } from '#/server/functions/tasks'
import { updateAction, deleteAction } from '#/server/functions/actions'
import { GoalCard, PlanCard, TaskCard, ActionCard, EntityList } from '#/components/entities'
import { DiffView } from '#/components/shared/DiffView'
import { DeleteConfirmation } from '#/components/shared/DeleteConfirmation'
import { TraceChain } from '#/components/shared/TraceChain'
import { BatchApproval } from '#/components/shared/BatchApproval'
import type { Goal, Plan, Task, Action } from '#/lib/types'
import { Loader2, TreePine } from 'lucide-react'

interface ComponentRendererProps {
  component: ChatComponent
}

function LoadingShell() {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
      <Loader2 className="h-4 w-4 animate-spin text-[var(--lagoon)]" />
      <span className="text-sm text-[var(--sea-ink-soft)]">Loading...</span>
    </div>
  )
}

function ErrorShell({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-900/10 dark:text-red-400">
      {message}
    </div>
  )
}

function PlaceholderCard({
  icon,
  label,
  description,
}: {
  icon: React.ReactNode
  label: string
  description: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-strong)] text-[var(--sea-ink-soft)]">
        {icon}
      </div>
      <div>
        <div className="text-sm font-medium text-[var(--sea-ink)]">{label}</div>
        <div className="text-xs text-[var(--sea-ink-soft)]">{description}</div>
      </div>
    </div>
  )
}

// ─── Single entity renderers ───────────────────────────────────────────────

function GoalCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: ['goal', entityId],
    queryFn: () => getGoal({ data: entityId }),
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updateGoal>[0]['data']) =>
      updateGoal({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
      void queryClient.invalidateQueries({ queryKey: ['goal', entityId] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteGoal({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
    },
  })

  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load goal" />
  return (
    <GoalCard
      goal={data}
      actions={{
        onEdit: (id) => {
          // Trigger edit — for now marks the goal as active to signal intent
          updateMutation.mutate({ id, status: 'active' })
        },
        onDelete: (id) => {
          deleteMutation.mutate(id)
        },
      }}
    />
  )
}

function PlanCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: ['plan', entityId],
    queryFn: () => getPlan({ data: entityId }),
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updatePlan>[0]['data']) =>
      updatePlan({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
      void queryClient.invalidateQueries({ queryKey: ['plan', entityId] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePlan({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
    },
  })

  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load plan" />
  return (
    <PlanCard
      plan={data}
      stepCount={data.steps?.length}
      actions={{
        onEdit: (id) => {
          updateMutation.mutate({ id, status: 'active' })
        },
        onDelete: (id) => {
          deleteMutation.mutate(id)
        },
      }}
    />
  )
}

function TaskCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: ['task', entityId],
    queryFn: () => getTask({ data: entityId }),
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updateTask>[0]['data']) =>
      updateTask({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
      void queryClient.invalidateQueries({ queryKey: ['task', entityId] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTask({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load task" />
  return (
    <TaskCard
      task={data}
      actionCount={data.actionsCount}
      actions={{
        onEdit: (id) => {
          updateMutation.mutate({ id, status: 'active' })
        },
        onDelete: (id) => {
          deleteMutation.mutate(id)
        },
      }}
    />
  )
}

function ActionCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: ['action', entityId],
    queryFn: () => getAction({ data: entityId }),
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updateAction>[0]['data']) =>
      updateAction({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
      void queryClient.invalidateQueries({ queryKey: ['action', entityId] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAction({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
    },
  })

  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load action" />
  return (
    <ActionCard
      action={data}
      actions={{
        onEdit: (id) => {
          updateMutation.mutate({ id, status: 'active' })
        },
        onDelete: (id) => {
          deleteMutation.mutate(id)
        },
      }}
    />
  )
}

// ─── List renderers ────────────────────────────────────────────────────────

function parseConfig(configJson: string | null): Record<string, unknown> {
  if (!configJson) return {}
  try {
    return JSON.parse(configJson) as Record<string, unknown>
  } catch {
    return {}
  }
}

function GoalListRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const { data, isLoading, error } = useQuery({
    queryKey: ['goals', config],
    queryFn: () =>
      getGoals({
        data: {
          categoryId: config.categoryId as string | undefined,
          type: config.type as string | undefined,
          priority: config.priority as string | undefined,
          status: config.status as string | undefined,
        },
      }),
  })

  if (isLoading) return <LoadingShell />
  if (error) return <ErrorShell message="Failed to load goals" />

  const goals = (data ?? []) as Goal[]
  return (
    <EntityList
      items={goals}
      renderItem={(goal) => <GoalCard goal={goal} compact />}
      emptyMessage="No goals found."
    />
  )
}

function PlanListRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const { data, isLoading, error } = useQuery({
    queryKey: ['plans', config],
    queryFn: () =>
      getPlans({
        data: {
          goalId: config.goalId as string | undefined,
          projectId: config.projectId as string | undefined,
          status: config.status as string | undefined,
        },
      }),
  })

  if (isLoading) return <LoadingShell />
  if (error) return <ErrorShell message="Failed to load plans" />

  const plans = (data ?? []) as Plan[]
  return (
    <EntityList
      items={plans}
      renderItem={(plan) => <PlanCard plan={plan} compact />}
      emptyMessage="No plans found."
    />
  )
}

function TaskListRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const { data, isLoading, error } = useQuery({
    queryKey: ['tasks', config],
    queryFn: () =>
      getTasks({
        data: {
          planId: config.planId as string | undefined,
          agentType: config.agentType as string | undefined,
          status: config.status as string | undefined,
        },
      }),
  })

  if (isLoading) return <LoadingShell />
  if (error) return <ErrorShell message="Failed to load tasks" />

  const tasks = (data ?? []) as Task[]
  return (
    <EntityList
      items={tasks}
      renderItem={(task) => <TaskCard task={task} compact />}
      emptyMessage="No tasks found."
    />
  )
}

function ActionListRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const { data, isLoading, error } = useQuery({
    queryKey: ['actions', config],
    queryFn: () =>
      getActions({
        data: {
          taskId: config.taskId as string | undefined,
          type: config.type as string | undefined,
          status: config.status as string | undefined,
        },
      }),
  })

  if (isLoading) return <LoadingShell />
  if (error) return <ErrorShell message="Failed to load actions" />

  const actionsList = (data ?? []) as Action[]
  return (
    <EntityList
      items={actionsList}
      renderItem={(action) => <ActionCard action={action} compact />}
      emptyMessage="No actions found."
    />
  )
}

// ─── Shared component renderers ──────────────────────────────────────────

function DiffViewRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const entityCode = (config.entityCode as string) ?? 'Unknown'
  const fields = (config.fields as Array<{
    label: string
    oldValue: string | number | null | undefined
    newValue: string | number | null | undefined
  }>) ?? []

  return (
    <DiffView
      entityCode={entityCode}
      fields={fields}
      onApply={config.onApply ? undefined : undefined}
      onRevert={config.onRevert ? undefined : undefined}
    />
  )
}

function DeleteConfirmationRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const entityCode = (config.entityCode as string) ?? ''
  const entityName = (config.entityName as string) ?? ''
  const cascadeItems = (config.cascadeItems as Array<{ count: number; label: string }>) ?? []

  return (
    <DeleteConfirmation
      entityCode={entityCode}
      entityName={entityName}
      cascadeItems={cascadeItems}
    />
  )
}

function TraceChainRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const nodes = (config.nodes as Array<{
    icon: string
    code: string
    label: string
    type: string
  }>) ?? []
  const currentIndex = (config.currentIndex as number) ?? 0

  return (
    <TraceChain
      nodes={nodes}
      currentIndex={currentIndex}
    />
  )
}

function BatchApprovalRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const phases = (config.phases as Array<{
    label: string
    items: Array<{ id: string; code: string; name: string; approved: boolean }>
  }>) ?? []

  return (
    <BatchApproval
      phases={phases}
    />
  )
}

// ─── Main ComponentRenderer ────────────────────────────────────────────────

export function ComponentRenderer({ component }: ComponentRendererProps) {
  switch (component.componentType) {
    case 'goal-card':
      return component.entityId ? (
        <GoalCardRenderer entityId={component.entityId} />
      ) : null

    case 'plan-card':
      return component.entityId ? (
        <PlanCardRenderer entityId={component.entityId} />
      ) : null

    case 'task-card':
      return component.entityId ? (
        <TaskCardRenderer entityId={component.entityId} />
      ) : null

    case 'action-card':
      return component.entityId ? (
        <ActionCardRenderer entityId={component.entityId} />
      ) : null

    case 'goal-list':
      return <GoalListRenderer configJson={component.configJson} />

    case 'plan-list':
      return <PlanListRenderer configJson={component.configJson} />

    case 'task-list':
      return <TaskListRenderer configJson={component.configJson} />

    case 'action-list':
      return <ActionListRenderer configJson={component.configJson} />

    case 'diff-view':
      return <DiffViewRenderer configJson={component.configJson} />

    case 'delete-confirmation':
      return <DeleteConfirmationRenderer configJson={component.configJson} />

    case 'trace-chain':
      return <TraceChainRenderer configJson={component.configJson} />

    case 'batch-approval':
      return <BatchApprovalRenderer configJson={component.configJson} />

    case 'goal-tree':
      return (
        <PlaceholderCard
          icon={<TreePine className="h-5 w-5" />}
          label="Goal Tree"
          description="Hierarchical goal decomposition view"
        />
      )

    default:
      return null
  }
}
