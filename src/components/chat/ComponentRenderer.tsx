import { useState } from 'react'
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
import { updateGoal, deleteGoal, getGoalTree } from '#/server/functions/goals'
import { updatePlan, deletePlan } from '#/server/functions/plans'
import { updateTask, deleteTask } from '#/server/functions/tasks'
import { updateAction, deleteAction } from '#/server/functions/actions'
import { traceEntity } from '#/server/functions/trace'
import { GoalCard, PlanCard, TaskCard, ActionCard, EntityList } from '#/components/entities'
import { GoalTree } from '#/components/entities/GoalTree'
import { DiffView } from '#/components/shared/DiffView'
import { DeleteConfirmation } from '#/components/shared/DeleteConfirmation'
import { TraceChain } from '#/components/shared/TraceChain'
import { InlineEditForm } from '#/components/shared/InlineEditForm'
import { BatchApproval } from '#/components/shared/BatchApproval'
import { OptionSelector } from '#/components/chat/OptionSelector'
import { useSendMessage } from '#/lib/hooks/use-chat'
import type { Goal, Plan, Task, Action } from '#/lib/types'
import { PipelineProgress } from './PipelineProgress'
import type { PipelineStage } from './PipelineProgress'
import { Loader2, TreePine, CheckCircle2, XCircle, AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react'

interface ComponentRendererProps {
  component: ChatComponent
  threadId?: string
}

type ComponentMode = 'view' | 'editing' | 'deleting' | 'deleted' | 'applied'

function LoadingShell() {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
      <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
      <span className="text-sm text-[var(--ink-soft)]">Loading...</span>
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

function StatusBanner({ type, message }: { type: 'success' | 'error'; message: string }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
        type === 'success'
          ? 'border-green-200 bg-green-50 text-green-700 dark:border-green-900/50 dark:bg-green-900/10 dark:text-green-400'
          : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-900/10 dark:text-red-400'
      }`}
    >
      {type === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <XCircle className="h-4 w-4 shrink-0" />
      )}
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
    <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-1)] p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--ink-soft)]">
        {icon}
      </div>
      <div>
        <div className="text-sm font-medium text-[var(--ink)]">{label}</div>
        <div className="text-xs text-[var(--ink-soft)]">{description}</div>
      </div>
    </div>
  )
}

// ─── Goal edit fields helper ─────────────────────────────────────────────

function goalToEditFields(goal: Goal) {
  return [
    { key: 'statement', label: 'Statement', type: 'textarea' as const, value: goal.statement },
    {
      key: 'priority',
      label: 'Priority',
      type: 'select' as const,
      value: goal.priority,
      options: [
        { label: 'Critical', value: 'critical' },
        { label: 'High', value: 'high' },
        { label: 'Medium', value: 'medium' },
        { label: 'Low', value: 'low' },
      ],
    },
    {
      key: 'type',
      label: 'Type',
      type: 'select' as const,
      value: goal.type,
      options: [
        { label: 'Achieve', value: 'achieve' },
        { label: 'Maintain', value: 'maintain' },
      ],
    },
    { key: 'kpiMetric', label: 'KPI Metric', type: 'text' as const, value: goal.kpiMetric ?? '' },
    { key: 'kpiTarget', label: 'KPI Target', type: 'text' as const, value: goal.kpiTarget ?? '' },
    { key: 'timeframe', label: 'Timeframe', type: 'text' as const, value: goal.timeframe ?? '' },
  ]
}

function planToEditFields(plan: Plan) {
  return [
    { key: 'name', label: 'Name', type: 'text' as const, value: plan.name },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      value: plan.status,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Active', value: 'active' },
        { label: 'Completed', value: 'completed' },
      ],
    },
    { key: 'estimatedDuration', label: 'Est. Duration', type: 'text' as const, value: plan.estimatedDuration ?? '' },
    { key: 'contextCondition', label: 'Context Condition', type: 'text' as const, value: plan.contextCondition ?? '' },
  ]
}

function taskToEditFields(task: Task) {
  return [
    { key: 'name', label: 'Name', type: 'text' as const, value: task.name },
    { key: 'description', label: 'Description', type: 'textarea' as const, value: task.description ?? '' },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      value: task.status,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Completed', value: 'completed' },
        { label: 'Failed', value: 'failed' },
      ],
    },
    { key: 'agentType', label: 'Agent Type', type: 'text' as const, value: task.agentType ?? '' },
  ]
}

function actionToEditFields(action: Action) {
  return [
    { key: 'name', label: 'Name', type: 'text' as const, value: action.name },
    {
      key: 'type',
      label: 'Type',
      type: 'select' as const,
      value: action.type,
      options: [
        { label: 'API Call', value: 'api_call' },
        { label: 'Compute', value: 'compute' },
        { label: 'Transform', value: 'transform' },
        { label: 'Store', value: 'store' },
      ],
    },
    { key: 'tool', label: 'Tool', type: 'text' as const, value: action.tool ?? '' },
    {
      key: 'status',
      label: 'Status',
      type: 'select' as const,
      value: action.status,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Completed', value: 'completed' },
        { label: 'Failed', value: 'failed' },
      ],
    },
  ]
}

// ─── Single entity renderers ───────────────────────────────────────────────

function GoalCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<ComponentMode>('view')
  const { data, isLoading, error } = useQuery({
    queryKey: ['goal', entityId],
    queryFn: () => getGoal({ data: entityId }),
    enabled: mode !== 'deleted',
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updateGoal>[0]['data']) =>
      updateGoal({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
      void queryClient.invalidateQueries({ queryKey: ['goal', entityId] })
      setMode('view')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteGoal({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
      setMode('deleted')
    },
  })

  if (mode === 'deleted') return <StatusBanner type="success" message="Goal deleted successfully." />
  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load goal" />

  if (mode === 'editing') {
    return (
      <InlineEditForm
        entityCode={data.code}
        fields={goalToEditFields(data)}
        onSave={(values) => {
          updateMutation.mutate({ id: entityId, ...values })
        }}
        onCancel={() => setMode('view')}
      />
    )
  }

  if (mode === 'deleting') {
    return (
      <DeleteConfirmation
        entityCode={data.code}
        entityName={data.statement}
        onConfirm={() => deleteMutation.mutate(entityId)}
        onCancel={() => setMode('view')}
      />
    )
  }

  return (
    <GoalCard
      goal={data}
      actions={{
        onEdit: () => setMode('editing'),
        onDelete: () => setMode('deleting'),
      }}
    />
  )
}

function PlanCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<ComponentMode>('view')
  const { data, isLoading, error } = useQuery({
    queryKey: ['plan', entityId],
    queryFn: () => getPlan({ data: entityId }),
    enabled: mode !== 'deleted',
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updatePlan>[0]['data']) =>
      updatePlan({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
      void queryClient.invalidateQueries({ queryKey: ['plan', entityId] })
      setMode('view')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePlan({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
      setMode('deleted')
    },
  })

  if (mode === 'deleted') return <StatusBanner type="success" message="Plan deleted successfully." />
  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load plan" />

  if (mode === 'editing') {
    return (
      <InlineEditForm
        entityCode={data.code}
        fields={planToEditFields(data)}
        onSave={(values) => {
          updateMutation.mutate({ id: entityId, ...values })
        }}
        onCancel={() => setMode('view')}
      />
    )
  }

  if (mode === 'deleting') {
    return (
      <DeleteConfirmation
        entityCode={data.code}
        entityName={data.name}
        onConfirm={() => deleteMutation.mutate(entityId)}
        onCancel={() => setMode('view')}
      />
    )
  }

  return (
    <PlanCard
      plan={data}
      stepCount={data.steps?.length}
      actions={{
        onEdit: () => setMode('editing'),
        onDelete: () => setMode('deleting'),
      }}
    />
  )
}

function TaskCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<ComponentMode>('view')
  const { data, isLoading, error } = useQuery({
    queryKey: ['task', entityId],
    queryFn: () => getTask({ data: entityId }),
    enabled: mode !== 'deleted',
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updateTask>[0]['data']) =>
      updateTask({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
      void queryClient.invalidateQueries({ queryKey: ['task', entityId] })
      setMode('view')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTask({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
      setMode('deleted')
    },
  })

  if (mode === 'deleted') return <StatusBanner type="success" message="Task deleted successfully." />
  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load task" />

  if (mode === 'editing') {
    return (
      <InlineEditForm
        entityCode={data.code}
        fields={taskToEditFields(data)}
        onSave={(values) => {
          updateMutation.mutate({ id: entityId, ...values })
        }}
        onCancel={() => setMode('view')}
      />
    )
  }

  if (mode === 'deleting') {
    return (
      <DeleteConfirmation
        entityCode={data.code}
        entityName={data.name}
        onConfirm={() => deleteMutation.mutate(entityId)}
        onCancel={() => setMode('view')}
      />
    )
  }

  return (
    <TaskCard
      task={data}
      actionCount={data.actionsCount}
      actions={{
        onEdit: () => setMode('editing'),
        onDelete: () => setMode('deleting'),
      }}
    />
  )
}

function ActionCardRenderer({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<ComponentMode>('view')
  const { data, isLoading, error } = useQuery({
    queryKey: ['action', entityId],
    queryFn: () => getAction({ data: entityId }),
    enabled: mode !== 'deleted',
  })

  const updateMutation = useMutation({
    mutationFn: (updates: Parameters<typeof updateAction>[0]['data']) =>
      updateAction({ data: updates }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
      void queryClient.invalidateQueries({ queryKey: ['action', entityId] })
      setMode('view')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAction({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
      setMode('deleted')
    },
  })

  if (mode === 'deleted') return <StatusBanner type="success" message="Action deleted successfully." />
  if (isLoading) return <LoadingShell />
  if (error || !data) return <ErrorShell message="Failed to load action" />

  if (mode === 'editing') {
    return (
      <InlineEditForm
        entityCode={data.code}
        fields={actionToEditFields(data)}
        onSave={(values) => {
          updateMutation.mutate({ id: entityId, ...values })
        }}
        onCancel={() => setMode('view')}
      />
    )
  }

  if (mode === 'deleting') {
    return (
      <DeleteConfirmation
        entityCode={data.code}
        entityName={data.name}
        onConfirm={() => deleteMutation.mutate(entityId)}
        onCancel={() => setMode('view')}
      />
    )
  }

  return (
    <ActionCard
      action={data}
      actions={{
        onEdit: () => setMode('editing'),
        onDelete: () => setMode('deleting'),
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

  const goalsList = (data ?? []) as Goal[]
  return (
    <EntityList
      items={goalsList}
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

  const plansList = (data ?? []) as Plan[]
  return (
    <EntityList
      items={plansList}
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

  const tasksList = (data ?? []) as Task[]
  return (
    <EntityList
      items={tasksList}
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

function DiffViewRenderer({
  configJson,
  entityType,
  entityId,
}: {
  configJson: string | null
  entityType: string | null
  entityId: string | null
}) {
  const queryClient = useQueryClient()
  const [applied, setApplied] = useState(false)
  const config = parseConfig(configJson)
  const entityCode = (config.entityCode as string) ?? 'Unknown'
  const fields =
    (config.fields as Array<{
      label: string
      oldValue: string | number | null | undefined
      newValue: string | number | null | undefined
    }>) ?? []

  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!entityId || !entityType) return
      const field = config.field as string
      const newValue = config.newValue as string
      if (!field || newValue === undefined) return
      const updates: Record<string, unknown> = { id: entityId, [field]: newValue }

      if (entityType === 'goal') {
        await updateGoal({ data: updates as any })
      } else if (entityType === 'plan') {
        await updatePlan({ data: updates as any })
      } else if (entityType === 'task') {
        await updateTask({ data: updates as any })
      } else if (entityType === 'action') {
        await updateAction({ data: updates as any })
      }
    },
    onSuccess: () => {
      if (entityType) {
        void queryClient.invalidateQueries({ queryKey: [entityType + 's'] })
        void queryClient.invalidateQueries({ queryKey: [entityType, entityId] })
      }
      setApplied(true)
    },
  })

  if (applied) {
    return <StatusBanner type="success" message={`Changes applied to ${entityCode} successfully.`} />
  }

  return (
    <DiffView
      entityCode={entityCode}
      fields={fields}
      onApply={() => applyMutation.mutate()}
      onRevert={() => setApplied(true)}
    />
  )
}

function DeleteConfirmationRenderer({
  configJson,
  entityType,
  entityId,
}: {
  configJson: string | null
  entityType: string | null
  entityId: string | null
}) {
  const queryClient = useQueryClient()
  const [deleted, setDeleted] = useState(false)
  const config = parseConfig(configJson)
  const entityCode = (config.entityCode as string) ?? ''
  const entityName = (config.entityName as string) ?? ''
  const cascadeItems = (config.cascadeItems as Array<{ count: number; label: string }>) ?? []

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!entityId || !entityType) return
      if (entityType === 'goal') await deleteGoal({ data: entityId })
      else if (entityType === 'plan') await deletePlan({ data: entityId })
      else if (entityType === 'task') await deleteTask({ data: entityId })
      else if (entityType === 'action') await deleteAction({ data: entityId })
    },
    onSuccess: () => {
      if (entityType) {
        void queryClient.invalidateQueries({ queryKey: [entityType + 's'] })
      }
      setDeleted(true)
    },
  })

  if (deleted) {
    return <StatusBanner type="success" message={`${entityCode} deleted successfully.`} />
  }

  return (
    <DeleteConfirmation
      entityCode={entityCode}
      entityName={entityName}
      cascadeItems={cascadeItems}
      onConfirm={() => deleteMutation.mutate()}
      onCancel={() => setDeleted(true)}
    />
  )
}

function TraceChainRenderer({
  configJson,
  entityType: compEntityType,
  entityId: compEntityId,
}: {
  configJson: string | null
  entityType: string | null
  entityId: string | null
}) {
  const config = parseConfig(configJson)

  // entityType/entityId can come from the component's direct fields or from config
  const entityType = compEntityType ?? (config.entityType as string) ?? null
  const entityId = compEntityId ?? (config.entityId as string) ?? null

  const { data, isLoading, error } = useQuery({
    queryKey: ['trace', entityType, entityId],
    queryFn: () =>
      traceEntity({ data: { entityType: entityType!, entityId: entityId! } }),
    enabled: !!entityType && !!entityId,
  })

  // If config already has nodes (pre-computed), use those
  const staticNodes =
    (config.nodes as Array<{
      icon: string
      code: string
      label: string
      type: string
    }>) ?? null

  if (staticNodes && staticNodes.length > 0) {
    const currentIndex = (config.currentIndex as number) ?? staticNodes.length - 1
    return <TraceChain nodes={staticNodes} currentIndex={currentIndex} />
  }

  if (!entityType || !entityId) {
    return <ErrorShell message="Trace: missing entityType or entityId" />
  }

  if (isLoading) return <LoadingShell />
  if (error) return <ErrorShell message="Failed to load trace" />

  const nodes = data ?? []
  if (nodes.length === 0) {
    return <ErrorShell message="No trace data found for this entity." />
  }

  // currentIndex = last node (the entity itself)
  return <TraceChain nodes={nodes} currentIndex={nodes.length - 1} />
}

function GoalTreeRenderer({ entityId }: { entityId: string }) {
  const { data: treeData, isLoading: treeLoading } = useQuery({
    queryKey: ['goal-tree', entityId],
    queryFn: () => getGoalTree({ data: entityId }),
  })

  const { data: goalData } = useQuery({
    queryKey: ['goal', entityId],
    queryFn: () => getGoal({ data: entityId }),
  })

  if (treeLoading) return <LoadingShell />
  if (!treeData) return <ErrorShell message="Failed to load goal tree" />

  const rootGoal = treeData
  const childGoals = treeData.children ?? []
  const obstaclesList = goalData?.obstacles ?? []

  return (
    <GoalTree
      rootGoal={rootGoal}
      childGoals={childGoals}
      obstacles={obstaclesList}
    />
  )
}

function BatchApprovalRenderer({ configJson, threadId }: { configJson: string | null; threadId?: string }) {
  const config = parseConfig(configJson)
  const sendMessage = useSendMessage()
  const [items, setItems] = useState<Array<{
    label: string
    items: Array<{ id: string; code: string; name: string; approved: boolean }>
  }>>(() =>
    (config.phases as Array<{
      label: string
      items: Array<{ id: string; code: string; name: string; approved: boolean }>
    }>) ?? [],
  )
  const planCode = (config.planCode as string) ?? ''

  function handleToggle(id: string, approved: boolean) {
    setItems((prev) =>
      prev.map((phase) => ({
        ...phase,
        items: phase.items.map((item) =>
          item.id === id ? { ...item, approved } : item,
        ),
      })),
    )
  }

  return (
    <BatchApproval
      phases={items}
      onApproveAll={() => {
        if (threadId) {
          sendMessage.mutate({ threadId, content: `approved all tasks for ${planCode}` })
        }
      }}
      onReject={() => {
        if (threadId) {
          sendMessage.mutate({ threadId, content: `rejected tasks for ${planCode}` })
        }
      }}
      onToggleItem={handleToggle}
    />
  )
}

function OptionSelectorRenderer({ configJson, threadId }: { configJson: string | null; threadId?: string }) {
  const config = parseConfig(configJson)
  const sendMessage = useSendMessage()
  const options =
    (config.options as Array<{ label: string; value: string }>) ?? []

  function handleSelect(value: string) {
    if (threadId) {
      sendMessage.mutate({ threadId, content: value })
    }
  }

  return <OptionSelector options={options} onSelect={handleSelect} />
}

function ImpactAnalysisRenderer({ configJson, threadId }: { configJson: string | null; threadId?: string }) {
  const config = parseConfig(configJson)
  const sendMessage = useSendMessage()
  const entityCode = (config.entityCode as string) ?? ''
  const changeType = (config.changeType as string) ?? 'delete'
  const impacts =
    (config.impacts as Array<{
      entityType: string
      count: number
      description: string
      severity: 'high' | 'medium' | 'low'
    }>) ?? []
  const totalAffected = (config.totalAffected as number) ?? 0

  const severityColors: Record<string, string> = {
    high: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/50',
    medium: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/50',
    low: 'bg-[var(--surface-2)] text-[var(--ink-soft)] border-[var(--line)]',
  }

  const maxSeverity = impacts.reduce((max, i) => {
    const order = { high: 3, medium: 2, low: 1 }
    return order[i.severity] > order[max] ? i.severity : max
  }, 'low' as 'high' | 'medium' | 'low')

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--line)]">
        <AlertTriangle className={`h-4 w-4 shrink-0 ${maxSeverity === 'high' ? 'text-red-500' : maxSeverity === 'medium' ? 'text-amber-500' : 'text-[var(--ink-soft)]'}`} />
        <span className="text-sm font-semibold text-[var(--ink)]">
          Impact Analysis
        </span>
        <span className="text-xs text-[var(--ink-soft)]">
          {totalAffected} downstream entit{totalAffected === 1 ? 'y' : 'ies'} affected
        </span>
      </div>

      {/* Impact items */}
      <div className="divide-y divide-[var(--line)]">
        {impacts.map((impact, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-2.5">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${severityColors[impact.severity]}`}
            >
              {impact.severity}
            </span>
            <span className="text-sm text-[var(--ink)]">{impact.description}</span>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-[var(--line)]">
        <button
          type="button"
          onClick={() => {
            if (threadId) {
              sendMessage.mutate({ threadId, content: `recalculate ${entityCode}` })
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-1.5 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Recalculate
        </button>
        <button
          type="button"
          onClick={() => {
            if (threadId) {
              sendMessage.mutate({ threadId, content: 'keep as-is' })
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-1.5 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Keep as-is
        </button>
      </div>
    </div>
  )
}

function PipelineProgressRenderer({ configJson }: { configJson: string | null }) {
  const config = parseConfig(configJson)
  const title = (config.title as string) ?? 'Pipeline'
  const stages = (config.stages as PipelineStage[]) ?? []
  const currentStageIndex = (config.currentStageIndex as number) ?? 0
  const totalDuration = (config.totalDuration as string) ?? undefined

  return (
    <PipelineProgress
      title={title}
      stages={stages}
      currentStageIndex={currentStageIndex}
      totalDuration={totalDuration}
    />
  )
}

// ─── Main ComponentRenderer ────────────────────────────────────────────────

export function ComponentRenderer({ component, threadId }: ComponentRendererProps) {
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
      return (
        <DiffViewRenderer
          configJson={component.configJson}
          entityType={component.entityType}
          entityId={component.entityId}
        />
      )

    case 'delete-confirmation':
      return (
        <DeleteConfirmationRenderer
          configJson={component.configJson}
          entityType={component.entityType}
          entityId={component.entityId}
        />
      )

    case 'trace-chain':
      return (
        <TraceChainRenderer
          configJson={component.configJson}
          entityType={component.entityType}
          entityId={component.entityId}
        />
      )

    case 'goal-tree':
      return component.entityId ? (
        <GoalTreeRenderer entityId={component.entityId} />
      ) : (
        <PlaceholderCard
          icon={<TreePine className="h-5 w-5" />}
          label="Goal Tree"
          description="No goal ID provided"
        />
      )

    case 'batch-approval':
      return <BatchApprovalRenderer configJson={component.configJson} threadId={threadId} />

    case 'option-selector':
      return <OptionSelectorRenderer configJson={component.configJson} threadId={threadId} />

    case 'impact-analysis':
      return <ImpactAnalysisRenderer configJson={component.configJson} threadId={threadId} />

    case 'pipeline-progress':
      return <PipelineProgressRenderer configJson={component.configJson} />

    default:
      return null
  }
}
