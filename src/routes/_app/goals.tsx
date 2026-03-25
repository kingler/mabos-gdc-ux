import { useState, useMemo, useCallback } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Target,
  Plus,
  ChevronDown,
  ChevronRight,
  Pencil,
  Trash2,
  GitBranch,
  Loader2,
  AlertTriangle,
  ClipboardList,
  Activity,
  BarChart3,
  Clock,
} from 'lucide-react'
import { cn } from '#/lib/utils'
import {
  useGoals,
  useGoal,
  useGoalTree,
  useCategories,
  useUpdateGoal,
  useDeleteGoal,
  useCreateGoal,
} from '#/lib/hooks/use-goals'
import { usePlans } from '#/lib/hooks/use-plans'
import { GoalCard } from '#/components/entities/GoalCard'
import { PlanCard } from '#/components/entities/PlanCard'
import { GoalTree } from '#/components/entities/GoalTree'
import { InlineEditForm } from '#/components/shared/InlineEditForm'
import { DeleteConfirmation } from '#/components/shared/DeleteConfirmation'
import { TraceChain } from '#/components/shared/TraceChain'
import { ErrorBoundary } from '#/components/shared/ErrorBoundary'
import { SkeletonList } from '#/components/shared/Skeleton'
import { useKeyboardNav } from '#/lib/hooks/use-keyboard-nav'
import { traceEntity } from '#/server/functions/trace'
import type { Goal, Category } from '#/lib/types'

export const Route = createFileRoute('/_app/goals')({
  component: GoalsPage,
})

// ─── Filter State ────────────────────────────────────────────────────────────

interface GoalFilters {
  categoryId: string
  type: string
  priority: string
}

const defaultFilters: GoalFilters = {
  categoryId: '',
  type: '',
  priority: '',
}

// ─── Main Page ───────────────────────────────────────────────────────────────

function GoalsPage() {
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
  const [filters, setFilters] = useState<GoalFilters>(defaultFilters)
  const [mode, setMode] = useState<'view' | 'edit' | 'delete' | 'create'>('view')

  // Data fetching
  const queryFilters = useMemo(() => {
    const f: Record<string, string> = {}
    if (filters.categoryId) f.categoryId = filters.categoryId
    if (filters.type) f.type = filters.type
    if (filters.priority) f.priority = filters.priority
    return Object.keys(f).length > 0 ? f : undefined
  }, [filters])

  const { data: goals = [], isLoading: goalsLoading } = useGoals(queryFilters)
  const { data: categoriesData = [] } = useCategories()
  const { data: selectedGoalDetail } = useGoal(selectedGoalId)
  const { data: goalTree } = useGoalTree(selectedGoalId)

  // Mutations
  const updateGoal = useUpdateGoal()
  const deleteGoalMut = useDeleteGoal()
  const createGoalMut = useCreateGoal()

  // Build category map for display
  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>()
    for (const cat of categoriesData) {
      map.set(cat.id, cat)
    }
    return map
  }, [categoriesData])

  // Group goals by category
  const groupedGoals = useMemo(() => {
    const groups = new Map<string, { category: Category | null; goals: Goal[] }>()
    for (const goal of goals) {
      const cat = categoryMap.get(goal.categoryId) ?? null
      const key = goal.categoryId
      if (!groups.has(key)) {
        groups.set(key, { category: cat, goals: [] })
      }
      groups.get(key)!.goals.push(goal)
    }
    return [...groups.entries()].sort((a, b) => {
      const aOrder = a[1].category?.sortOrder ?? 999
      const bOrder = b[1].category?.sortOrder ?? 999
      return aOrder - bOrder
    })
  }, [goals, categoryMap])

  // Flatten goals for keyboard navigation
  const flatGoals = useMemo(() => {
    const result: Goal[] = []
    for (const [, group] of groupedGoals) {
      result.push(...group.goals)
    }
    return result
  }, [groupedGoals])

  const [kbIndex, setKbIndex] = useState(-1)

  const handleKbConfirm = useCallback(
    (goal: Goal) => {
      setSelectedGoalId(goal.id)
      setMode('view')
    },
    [],
  )

  const { containerRef: goalListRef } = useKeyboardNav({
    items: flatGoals,
    selectedIndex: kbIndex,
    onSelect: setKbIndex,
    onConfirm: handleKbConfirm,
    enabled: flatGoals.length > 0,
  })

  // Extract child goals from tree for GoalTree component
  const treeChildGoals = useMemo(() => {
    if (!goalTree || !('children' in goalTree)) return []
    return (goalTree as any).children as Goal[]
  }, [goalTree])

  // Extract obstacles from selected goal detail
  const selectedObstacles = useMemo(() => {
    if (!selectedGoalDetail || !('obstacles' in selectedGoalDetail)) return []
    return (selectedGoalDetail as any).obstacles ?? []
  }, [selectedGoalDetail])

  const selectedGoal = useMemo(() => {
    if (!selectedGoalDetail) return null
    // Remove obstacles from the spread to get just the Goal
    if ('obstacles' in selectedGoalDetail) {
      const { obstacles: _obs, ...goal } = selectedGoalDetail as any
      return goal as Goal
    }
    return selectedGoalDetail as Goal
  }, [selectedGoalDetail])

  // Handlers
  function handleSelectGoal(id: string) {
    setSelectedGoalId(id)
    setMode('view')
  }

  function handleEdit() {
    setMode('edit')
  }

  function handleDelete() {
    setMode('delete')
  }

  function handleCancelEdit() {
    setMode('view')
  }

  function handleSaveEdit(values: Record<string, string | number>) {
    if (!selectedGoalId) return
    updateGoal.mutate(
      {
        id: selectedGoalId,
        statement: String(values.statement ?? ''),
        type: String(values.type ?? 'achieve'),
        priority: String(values.priority ?? 'medium'),
        kpiMetric: values.kpiMetric ? String(values.kpiMetric) : null,
        kpiTarget: values.kpiTarget ? String(values.kpiTarget) : null,
        timeframe: values.timeframe ? String(values.timeframe) : null,
        achievementCondition: values.achievementCondition
          ? String(values.achievementCondition)
          : null,
      },
      { onSuccess: () => setMode('view') },
    )
  }

  function handleConfirmDelete() {
    if (!selectedGoalId) return
    deleteGoalMut.mutate(selectedGoalId, {
      onSuccess: () => {
        setSelectedGoalId(null)
        setMode('view')
      },
    })
  }

  function handleNewGoal() {
    setMode('create')
    setSelectedGoalId(null)
  }

  function handleCreateGoal(values: Record<string, string | number>) {
    const catId = String(values.categoryId || categoriesData[0]?.id || '')
    createGoalMut.mutate(
      {
        categoryId: catId,
        code: String(values.code || ''),
        statement: String(values.statement || ''),
        type: String(values.type || 'achieve'),
        priority: String(values.priority || 'medium'),
        status: 'draft',
      },
      {
        onSuccess: (newGoal) => {
          if (newGoal) {
            setSelectedGoalId(newGoal.id)
          }
          setMode('view')
        },
      },
    )
  }

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* ── Left Panel: Goal list with filters ── */}
      <div className="w-full md:w-[350px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--line)] flex flex-col bg-[var(--surface-1)]">
        {/* Header */}
        <div className="px-4 pt-5 pb-3">
          <h1 className="text-lg font-bold text-[var(--ink)] flex items-center gap-2">
            <Target className="w-5 h-5 text-[var(--ink)]" />
            Goals
          </h1>
        </div>

        {/* Filter bar */}
        <div className="px-4 pb-3 space-y-2">
          <FilterSelect
            label="Category"
            value={filters.categoryId}
            onChange={(v) => setFilters((f) => ({ ...f, categoryId: v }))}
            options={[
              { label: 'All categories', value: '' },
              ...categoriesData.map((c) => ({
                label: `${c.code} - ${c.name}`,
                value: c.id,
              })),
            ]}
          />
          <div className="flex gap-2">
            <FilterSelect
              label="Type"
              value={filters.type}
              onChange={(v) => setFilters((f) => ({ ...f, type: v }))}
              options={[
                { label: 'All types', value: '' },
                { label: 'Achieve', value: 'achieve' },
                { label: 'Maintain', value: 'maintain' },
              ]}
            />
            <FilterSelect
              label="Priority"
              value={filters.priority}
              onChange={(v) => setFilters((f) => ({ ...f, priority: v }))}
              options={[
                { label: 'All', value: '' },
                { label: 'Critical', value: 'critical' },
                { label: 'High', value: 'high' },
                { label: 'Medium', value: 'medium' },
                { label: 'Low', value: 'low' },
              ]}
            />
          </div>
        </div>

        {/* Goal list */}
        <div
          ref={goalListRef}
          tabIndex={0}
          className="flex-1 overflow-auto px-3 pb-3 focus:outline-none"
        >
          {goalsLoading ? (
            <div className="px-1 py-2">
              <SkeletonList count={8} />
            </div>
          ) : groupedGoals.length === 0 ? (
            <div className="text-sm text-[var(--ink-soft)] py-8 text-center">
              No goals found.
            </div>
          ) : (
            groupedGoals.map(([catId, group]) => (
              <CategoryGroup
                key={catId}
                categoryName={group.category?.name ?? 'Uncategorized'}
                categoryCode={group.category?.code ?? ''}
                goals={group.goals}
                selectedGoalId={selectedGoalId}
                kbHighlightId={kbIndex >= 0 ? flatGoals[kbIndex]?.id ?? null : null}
                onSelectGoal={handleSelectGoal}
              />
            ))
          )}
        </div>

        {/* New Goal button */}
        <div className="px-4 py-3 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={handleNewGoal}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Goal
          </button>
        </div>
      </div>

      {/* ── Right Panel: Detail ── */}
      <div className="flex-1 overflow-auto p-6">
        <ErrorBoundary>
          {mode === 'create' ? (
            <CreateGoalPanel
              categories={categoriesData}
              onSave={handleCreateGoal}
              onCancel={() => setMode('view')}
            />
          ) : selectedGoal ? (
            <GoalDetailPanel
              goal={selectedGoal}
              category={categoryMap.get(selectedGoal.categoryId)}
              childGoals={treeChildGoals}
              obstacles={selectedObstacles}
              mode={mode}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onCancelEdit={handleCancelEdit}
              onSaveEdit={handleSaveEdit}
              onConfirmDelete={handleConfirmDelete}
              onCancelDelete={() => setMode('view')}
              onGoalClick={handleSelectGoal}
              onAddSubGoal={() => {
                setMode('create')
              }}
            />
          ) : (
            <EmptyState />
          )}
        </ErrorBoundary>
      </div>
    </div>
  )
}

// ─── Filter Select ───────────────────────────────────────────────────────────

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { label: string; value: string }[]
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-[var(--line)] rounded-lg px-2.5 py-1.5 bg-[var(--surface-2)] text-[var(--ink)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}

// ─── Category Group (collapsible) ────────────────────────────────────────────

function CategoryGroup({
  categoryName,
  categoryCode,
  goals,
  selectedGoalId,
  kbHighlightId,
  onSelectGoal,
}: {
  categoryName: string
  categoryCode: string
  goals: Goal[]
  selectedGoalId: string | null
  kbHighlightId: string | null
  onSelectGoal: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1.5 w-full text-left px-1 py-1.5 rounded-md hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-soft)]" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-soft)]" />
        )}
        <span className="text-xs font-semibold text-[var(--ink-soft)] uppercase tracking-wider">
          {categoryCode && `${categoryCode} \u2014 `}{categoryName}
        </span>
        <span className="text-xs text-[var(--ink-soft)] ml-auto">{goals.length}</span>
      </button>
      {expanded && (
        <div className="space-y-1 mt-1">
          {goals.map((goal) => (
            <button
              key={goal.id}
              type="button"
              data-kb-item
              onClick={() => onSelectGoal(goal.id)}
              className={cn(
                'w-full text-left rounded-lg transition-colors cursor-pointer',
                selectedGoalId === goal.id
                  ? 'ring-2 ring-[var(--accent)] ring-offset-1'
                  : '',
                kbHighlightId === goal.id && selectedGoalId !== goal.id
                  ? 'bg-[var(--surface-2)]'
                  : '',
              )}
            >
              <GoalCard goal={goal} compact />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Tab Types ──────────────────────────────────────────────────────────────

type DetailTab = 'overview' | 'plans' | 'trace' | 'activity'

const TABS: { key: DetailTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'plans', label: 'Plans' },
  { key: 'trace', label: 'Trace' },
  { key: 'activity', label: 'Activity' },
]

// ─── Goal Detail Panel ───────────────────────────────────────────────────────

function GoalDetailPanel({
  goal,
  category,
  childGoals,
  obstacles,
  mode,
  onEdit,
  onDelete,
  onCancelEdit,
  onSaveEdit,
  onConfirmDelete,
  onCancelDelete,
  onGoalClick,
  onAddSubGoal,
}: {
  goal: Goal
  category?: Category
  childGoals: Goal[]
  obstacles: any[]
  mode: string
  onEdit: () => void
  onDelete: () => void
  onCancelEdit: () => void
  onSaveEdit: (values: Record<string, string | number>) => void
  onConfirmDelete: () => void
  onCancelDelete: () => void
  onGoalClick: (id: string) => void
  onAddSubGoal: (parentId: string) => void
}) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview')

  return (
    <div className="max-w-3xl space-y-5 rise-in">
      {/* Edit mode */}
      {mode === 'edit' ? (
        <InlineEditForm
          entityCode={goal.code}
          fields={[
            { key: 'statement', label: 'Statement', type: 'text', value: goal.statement },
            {
              key: 'type',
              label: 'Type',
              type: 'select',
              value: goal.type,
              options: [
                { label: 'Achieve', value: 'achieve' },
                { label: 'Maintain', value: 'maintain' },
              ],
            },
            {
              key: 'priority',
              label: 'Priority',
              type: 'select',
              value: goal.priority,
              options: [
                { label: 'Critical', value: 'critical' },
                { label: 'High', value: 'high' },
                { label: 'Medium', value: 'medium' },
                { label: 'Low', value: 'low' },
              ],
            },
            { key: 'kpiMetric', label: 'KPI Metric', type: 'text', value: goal.kpiMetric ?? '' },
            { key: 'kpiTarget', label: 'KPI Target', type: 'text', value: goal.kpiTarget ?? '' },
            { key: 'timeframe', label: 'Timeframe', type: 'text', value: goal.timeframe ?? '' },
            {
              key: 'achievementCondition',
              label: 'Achievement Condition',
              type: 'textarea',
              value: goal.achievementCondition ?? '',
            },
          ]}
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
        />
      ) : mode === 'delete' ? (
        <DeleteConfirmation
          entityCode={goal.code}
          entityName={goal.statement}
          onConfirm={onConfirmDelete}
          onCancel={onCancelDelete}
        />
      ) : (
        <>
          {/* Full goal card (expanded by default) */}
          <GoalCard
            goal={goal}
            category={category}
            actions={{
              onEdit: () => onEdit(),
              onDelete: () => onDelete(),
            }}
          />

          {/* Action bar */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>

          {/* ── Tab Navigation ── */}
          <div className="flex border-b border-[var(--line)] mt-4">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-4 py-2 text-sm font-medium transition-colors cursor-pointer',
                  activeTab === tab.key
                    ? 'text-[var(--ink)] border-b-2 border-[var(--accent)]'
                    : 'text-[var(--ink-soft)] hover:text-[var(--ink)]',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Tab Content ── */}
          <div className="pt-4">
            {activeTab === 'overview' && (
              <OverviewTab
                goal={goal}
                childGoals={childGoals}
                obstacles={obstacles}
                onGoalClick={onGoalClick}
                onAddSubGoal={onAddSubGoal}
              />
            )}
            {activeTab === 'plans' && <PlansTab goalId={goal.id} />}
            {activeTab === 'trace' && <TraceTab goalId={goal.id} />}
            {activeTab === 'activity' && <ActivityTab />}
          </div>
        </>
      )}
    </div>
  )
}

// ─── Overview Tab ───────────────────────────────────────────────────────────

function OverviewTab({
  goal,
  childGoals,
  obstacles,
  onGoalClick,
  onAddSubGoal,
}: {
  goal: Goal
  childGoals: Goal[]
  obstacles: any[]
  onGoalClick: (id: string) => void
  onAddSubGoal: (parentId: string) => void
}) {
  const hasMetrics = goal.kpiMetric || goal.kpiTarget || goal.timeframe

  return (
    <div className="space-y-5">
      {/* Key Metrics Grid */}
      {hasMetrics && (
        <div>
          <h3 className="text-sm font-semibold text-[var(--ink)] mb-2 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[var(--ink-soft)]" />
            Key Metrics
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {goal.kpiMetric && (
              <MetricCard label="KPI Metric" value={goal.kpiMetric} />
            )}
            {goal.kpiTarget && (
              <MetricCard label="Target" value={goal.kpiTarget} />
            )}
            {goal.kpiCurrent && (
              <MetricCard label="Current" value={goal.kpiCurrent} />
            )}
            {goal.timeframe && (
              <MetricCard
                label="Timeframe"
                value={goal.timeframe}
                icon={<Clock className="w-3.5 h-3.5" />}
              />
            )}
          </div>
        </div>
      )}

      {/* Goal tree */}
      {childGoals.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold text-[var(--ink)] mb-2">
            Refinement Tree
          </h3>
          <GoalTree
            rootGoal={goal}
            childGoals={childGoals}
            obstacles={obstacles}
            onGoalClick={onGoalClick}
            onAddSubGoal={onAddSubGoal}
          />
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-1)] p-4 text-center">
          <p className="text-sm text-[var(--ink-soft)]">
            This is a leaf goal. No sub-goals.
          </p>
        </div>
      )}

      {/* Obstacles section */}
      {obstacles.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[var(--ink)] mb-2 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-[var(--ink-soft)]" />
            Obstacles
            <span className="ml-1 text-xs font-normal text-[var(--ink-soft)]">
              ({obstacles.length})
            </span>
          </h3>
          <div className="space-y-2">
            {obstacles.map((obs: any, i: number) => (
              <div
                key={obs.id ?? i}
                className="flex items-start gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] px-3 py-2"
              >
                <span className="shrink-0 text-[var(--ink-soft)] mt-0.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm text-[var(--ink)]">
                    {obs.description ?? obs.statement ?? 'Unknown obstacle'}
                  </p>
                  {obs.severity && (
                    <span className="text-xs text-[var(--ink-muted)] capitalize">
                      {obs.severity} severity
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Metric Card ────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon?: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-1)] p-3">
      <div className="text-xs text-[var(--ink-muted)] uppercase tracking-wider flex items-center gap-1">
        {icon}
        {label}
      </div>
      <div className="text-sm font-medium text-[var(--ink)] mt-1">{value}</div>
    </div>
  )
}

// ─── Plans Tab ──────────────────────────────────────────────────────────────

function PlansTab({ goalId }: { goalId: string }) {
  const navigate = useNavigate()
  const { data: plansData = [], isLoading } = usePlans({ goalId })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 text-[var(--ink-soft)]">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    )
  }

  if (plansData.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-1)] p-6 text-center">
        <ClipboardList className="w-8 h-8 text-[var(--ink-muted)] mx-auto mb-2" />
        <p className="text-sm text-[var(--ink-soft)] mb-3">
          No plans generated yet.
        </p>
        <button
          type="button"
          onClick={() => navigate({ to: '/plans' })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Generate Plans
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {plansData.map((plan: any) => (
        <button
          key={plan.id}
          type="button"
          onClick={() => navigate({ to: '/plans' })}
          className="w-full text-left cursor-pointer"
        >
          <PlanCard plan={plan} compact />
        </button>
      ))}
    </div>
  )
}

// ─── Trace Tab ──────────────────────────────────────────────────────────────

function TraceTab({ goalId }: { goalId: string }) {
  const {
    data: traceData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['trace', 'goal', goalId],
    queryFn: () =>
      traceEntity({ data: { entityType: 'goal', entityId: goalId } }),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 text-[var(--ink-soft)]">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    )
  }

  if (error || !traceData || traceData.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-1)] p-6 text-center">
        <GitBranch className="w-8 h-8 text-[var(--ink-muted)] mx-auto mb-2" />
        <p className="text-sm text-[var(--ink-soft)]">
          No trace data found for this goal.
        </p>
      </div>
    )
  }

  // The current goal is the last node in the trace
  const currentIndex = traceData.length - 1

  return (
    <div>
      <p className="text-xs text-[var(--ink-soft)] mb-3">
        Full lineage from mission to this goal:
      </p>
      <TraceChain nodes={traceData} currentIndex={currentIndex} />
    </div>
  )
}

// ─── Activity Tab ───────────────────────────────────────────────────────────

function ActivityTab() {
  return (
    <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-1)] p-6 text-center">
      <Activity className="w-8 h-8 text-[var(--ink-muted)] mx-auto mb-2" />
      <p className="text-sm text-[var(--ink-soft)]">
        Activity log coming soon.
      </p>
    </div>
  )
}

// ─── Create Goal Panel ───────────────────────────────────────────────────────

function CreateGoalPanel({
  categories,
  onSave,
  onCancel,
}: {
  categories: Category[]
  onSave: (values: Record<string, string | number>) => void
  onCancel: () => void
}) {
  return (
    <div className="max-w-3xl rise-in">
      <InlineEditForm
        entityCode="New Goal"
        fields={[
          { key: 'code', label: 'Code', type: 'text', value: '' },
          { key: 'statement', label: 'Statement', type: 'text', value: '' },
          {
            key: 'categoryId',
            label: 'Category',
            type: 'select',
            value: categories[0]?.id ?? '',
            options: categories.map((c) => ({
              label: `${c.code} - ${c.name}`,
              value: c.id,
            })),
          },
          {
            key: 'type',
            label: 'Type',
            type: 'select',
            value: 'achieve',
            options: [
              { label: 'Achieve', value: 'achieve' },
              { label: 'Maintain', value: 'maintain' },
            ],
          },
          {
            key: 'priority',
            label: 'Priority',
            type: 'select',
            value: 'medium',
            options: [
              { label: 'Critical', value: 'critical' },
              { label: 'High', value: 'high' },
              { label: 'Medium', value: 'medium' },
              { label: 'Low', value: 'low' },
            ],
          },
        ]}
        onSave={onSave}
        onCancel={onCancel}
      />
    </div>
  )
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center text-[var(--ink-soft)]">
      <Target className="w-12 h-12 mb-3 opacity-30" />
      <p className="text-sm font-medium">Select a goal to view details</p>
      <p className="text-xs mt-1">Or create a new goal to get started</p>
    </div>
  )
}
