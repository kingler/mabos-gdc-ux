import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/')({
  component: DashboardPage,
})

function DashboardPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-[var(--sea-ink)]">Dashboard</h1>
      <p className="mt-2 text-[var(--sea-ink-soft)]">
        Overview of goals, plans, and progress — coming soon.
      </p>
    </div>
  )
}
