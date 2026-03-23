import { useState, useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Target,
  Plus,
  ChevronDown,
  ChevronRight,
  Pencil,
  Trash2,
  GitBranch,
  Loader2,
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
import { GoalCard } from '#/components/entities/GoalCard'
import { GoalTree } from '#/components/entities/GoalTree'
import { InlineEditForm } from '#/components/shared/InlineEditForm'
import { DeleteConfirmation } from '#/components/shared/DeleteConfirmation'
import { TraceChain } from '#/components/shared/TraceChain'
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
  const [mode, setMode] = useState<'view' | 'edit' | 'delete' | 'trace' | 'create'>('view')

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

  function handleTrace() {
    setMode('trace')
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
    <div className="flex h-full">
      {/* ── Left Panel: Goal list with filters ── */}
      <div className="w-[350px] shrink-0 border-r border-[var(--line)] flex flex-col bg-[var(--surface)]">
        {/* Header */}
        <div className="px-4 pt-5 pb-3">
          <h1 className="text-lg font-bold text-[var(--sea-ink)] flex items-center gap-2">
            <Target className="w-5 h-5 text-[var(--lagoon)]" />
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
        <div className="flex-1 overflow-auto px-3 pb-3">
          {goalsLoading ? (
            <div className="flex items-center justify-center py-12 text-[var(--sea-ink-soft)]">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : groupedGoals.length === 0 ? (
            <div className="text-sm text-[var(--sea-ink-soft)] py-8 text-center">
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
            className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[var(--lagoon)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Goal
          </button>
        </div>
      </div>

      {/* ── Right Panel: Detail ── */}
      <div className="flex-1 overflow-auto p-6">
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
            onTrace={handleTrace}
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
      className="w-full border border-[var(--line)] rounded-lg px-2.5 py-1.5 bg-[var(--surface-strong)] text-[var(--sea-ink)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)] focus:border-transparent"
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
  onSelectGoal,
}: {
  categoryName: string
  categoryCode: string
  goals: Goal[]
  selectedGoalId: string | null
  onSelectGoal: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1.5 w-full text-left px-1 py-1.5 rounded-md hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-[var(--sea-ink-soft)]" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[var(--sea-ink-soft)]" />
        )}
        <span className="text-xs font-semibold text-[var(--sea-ink-soft)] uppercase tracking-wider">
          {categoryCode && `${categoryCode} \u2014 `}{categoryName}
        </span>
        <span className="text-xs text-[var(--sea-ink-soft)] ml-auto">{goals.length}</span>
      </button>
      {expanded && (
        <div className="space-y-1 mt-1">
          {goals.map((goal) => (
            <button
              key={goal.id}
              type="button"
              onClick={() => onSelectGoal(goal.id)}
              className={cn(
                'w-full text-left rounded-lg transition-colors cursor-pointer',
                selectedGoalId === goal.id
                  ? 'ring-2 ring-[var(--lagoon)] ring-offset-1'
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

// ─── Goal Detail Panel ───────────────────────────────────────────────────────

function GoalDetailPanel({
  goal,
  category,
  childGoals,
  obstacles,
  mode,
  onEdit,
  onDelete,
  onTrace,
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
  onTrace: () => void
  onCancelEdit: () => void
  onSaveEdit: (values: Record<string, string | number>) => void
  onConfirmDelete: () => void
  onCancelDelete: () => void
  onGoalClick: (id: string) => void
  onAddSubGoal: (parentId: string) => void
}) {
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
          {/* Full goal card */}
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
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
            <button
              type="button"
              onClick={onTrace}
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--lagoon-deep)] hover:text-[var(--lagoon)] px-3 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
            >
              <GitBranch className="w-3.5 h-3.5" />
              Trace
            </button>
          </div>

          {/* Goal tree */}
          {(childGoals.length > 0 || obstacles.length > 0) && (
            <div>
              <h3 className="text-sm font-semibold text-[var(--sea-ink)] mb-2">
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
          )}

          {/* Trace chain */}
          {mode === 'trace' && (
            <div>
              <h3 className="text-sm font-semibold text-[var(--sea-ink)] mb-2">
                Trace Chain
              </h3>
              <TraceChain
                nodes={[
                  {
                    icon: '\uD83C\uDFAF',
                    code: goal.code,
                    label: goal.statement,
                    type: 'goal',
                  },
                ]}
                currentIndex={0}
              />
              <button
                type="button"
                onClick={onCancelDelete}
                className="mt-2 text-xs text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)] cursor-pointer"
              >
                Close trace
              </button>
            </div>
          )}
        </>
      )}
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
    <div className="flex flex-col items-center justify-center h-full text-center text-[var(--sea-ink-soft)]">
      <Target className="w-12 h-12 mb-3 opacity-30" />
      <p className="text-sm font-medium">Select a goal to view details</p>
      <p className="text-xs mt-1">Or create a new goal to get started</p>
    </div>
  )
}
