import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/goals')({
  component: GoalsPage,
})

function GoalsPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-[var(--sea-ink)]">Goals</h1>
      <p className="mt-2 text-[var(--sea-ink-soft)]">
        Goal management view — coming soon.
      </p>
    </div>
  )
}
