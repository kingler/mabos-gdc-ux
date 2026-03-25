import { createFileRoute, Link } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Target, Map, ListChecks, Zap, Plus, MessageSquare, Database } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useDashboardStats } from '#/lib/hooks/use-dashboard'
import { runSeed } from '#/server/functions/seed'
import { SkeletonStatCard } from '#/components/shared/Skeleton'

export const Route = createFileRoute('/_app/')({
  component: DashboardPage,
})

// ─── Priority color mapping ──────────────────────────────────────────────────

const priorityColors: Record<string, { bg: string; text: string }> = {
  critical: { bg: 'bg-[var(--surface-2)]', text: 'text-[var(--ink-soft)]' },
  high: { bg: 'bg-[var(--surface-2)]', text: 'text-[var(--ink-soft)]' },
  medium: { bg: 'bg-[var(--surface-2)]', text: 'text-[var(--ink-soft)]' },
  low: { bg: 'bg-[var(--surface-2)]', text: 'text-[var(--ink-soft)]' },
}

// ─── Stat Card ───────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  count,
  to,
  accentColor,
  delay,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  count: number
  to: string
  accentColor: string
  delay: number
}) {
  return (
    <Link
      to={to}
      className={cn(
        'rise-in group flex flex-col gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-5',
        'transition-shadow hover:shadow-md',
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-3">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', accentColor)}>
          <Icon className="h-5 w-5 text-[var(--ink-soft)]" />
        </div>
        <span className="text-sm font-medium text-[var(--ink-soft)]">{label}</span>
      </div>
      <span className="text-3xl font-bold text-[var(--ink)]">{count}</span>
    </Link>
  )
}

// ─── Category Bar Chart ──────────────────────────────────────────────────────

function CategoryBarChart({
  data,
}: {
  data: { category: string; code: string; count: number }[]
}) {
  const maxCount = Math.max(...data.map((d) => d.count), 1)

  return (
    <div className="flex flex-col gap-3">
      {data.map((item) => (
        <div key={item.code} className="flex items-center gap-3">
          <span className="w-16 shrink-0 text-right text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            {item.code}
          </span>
          <div className="relative h-7 flex-1 overflow-hidden rounded-md bg-[var(--line)]">
            <div
              className="h-full rounded-md bg-[var(--accent)] transition-all duration-700 ease-out"
              style={{ width: `${(item.count / maxCount) * 100}%` }}
            />
          </div>
          <span className="w-8 text-right text-sm font-semibold text-[var(--ink)]">
            {item.count}
          </span>
        </div>
      ))}
      {data.length === 0 && (
        <p className="text-sm text-[var(--ink-soft)]">No categories yet.</p>
      )}
    </div>
  )
}

// ─── Priority Breakdown ──────────────────────────────────────────────────────

function PriorityBreakdown({
  data,
}: {
  data: { priority: string; count: number }[]
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0)

  return (
    <div className="flex flex-col gap-4">
      {data.map((item) => {
        const colors = priorityColors[item.priority] ?? {
          bg: 'bg-gray-100',
          text: 'text-gray-700',
        }
        const pct = total > 0 ? Math.round((item.count / total) * 100) : 0
        return (
          <div key={item.priority} className="flex items-center gap-3">
            <span
              className={cn(
                'inline-flex w-20 items-center justify-center rounded-full px-3 py-1 text-xs font-semibold capitalize',
                colors.bg,
                colors.text,
              )}
            >
              {item.priority}
            </span>
            <div className="relative h-5 flex-1 overflow-hidden rounded-full bg-[var(--line)]">
              <div
                className={cn('h-full rounded-full transition-all duration-700 ease-out', colors.bg)}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-10 text-right text-sm font-semibold text-[var(--ink)]">
              {item.count}
            </span>
          </div>
        )
      })}
      {data.length === 0 && (
        <p className="text-sm text-[var(--ink-soft)]">No goals yet.</p>
      )}
    </div>
  )
}

// ─── Dashboard Page ──────────────────────────────────────────────────────────

function DashboardPage() {
  const { data, isLoading } = useDashboardStats()
  const queryClient = useQueryClient()

  const seedMutation = useMutation({
    mutationFn: () => runSeed(),
    onSuccess: () => {
      queryClient.invalidateQueries()
    },
  })

  if (isLoading || !data) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 p-6">
        <div>
          <div className="h-7 w-40 animate-pulse rounded bg-[var(--surface-3)]" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-[var(--surface-3)]" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonStatCard key={i} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      {/* Header */}
      <div className="rise-in">
        <h1 className="text-2xl font-bold text-[var(--ink)]">Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          Overview of your goal decomposition system
        </p>
      </div>

      {/* Row 1: Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Target}
          label="Goals"
          count={data.totals.goals}
          to="/goals"
          accentColor="bg-[var(--accent)]"
          delay={0}
        />
        <StatCard
          icon={Map}
          label="Plans"
          count={data.totals.plans}
          to="/plans"
          accentColor="bg-[var(--surface-3)]"
          delay={50}
        />
        <StatCard
          icon={ListChecks}
          label="Tasks"
          count={data.totals.tasks}
          to="/tasks"
          accentColor="bg-[var(--surface-3)]"
          delay={100}
        />
        <StatCard
          icon={Zap}
          label="Actions"
          count={data.totals.actions}
          to="/actions"
          accentColor="bg-[var(--surface-3)]"
          delay={150}
        />
      </div>

      {/* Row 2: Breakdowns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Goals by Category */}
        <div
          className="rise-in rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-6"
          style={{ animationDelay: '200ms' }}
        >
          <h2 className="mb-4 text-lg font-semibold text-[var(--ink)]">
            Goals by Category
          </h2>
          <CategoryBarChart data={data.goalsByCategory} />
        </div>

        {/* Goals by Priority */}
        <div
          className="rise-in rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-6"
          style={{ animationDelay: '250ms' }}
        >
          <h2 className="mb-4 text-lg font-semibold text-[var(--ink)]">
            Goals by Priority
          </h2>
          <PriorityBreakdown data={data.goalsByPriority} />
        </div>
      </div>

      {/* Row 3: Quick Actions */}
      <div
        className="rise-in rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-6"
        style={{ animationDelay: '300ms' }}
      >
        <h2 className="mb-4 text-lg font-semibold text-[var(--ink)]">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/goals"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            New Goal
          </Link>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--ink)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <MessageSquare className="h-4 w-4" />
            Open Chat
          </Link>
          <button
            type="button"
            onClick={() => seedMutation.mutate()}
            disabled={seedMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-1)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--line)] disabled:opacity-50"
          >
            <Database className="h-4 w-4" />
            {seedMutation.isPending ? 'Seeding...' : 'Seed Database'}
          </button>
        </div>
      </div>
    </div>
  )
}
