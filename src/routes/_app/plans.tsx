import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/plans')({
  component: PlansPage,
})

function PlansPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-[var(--sea-ink)]">Plans</h1>
      <p className="mt-2 text-[var(--sea-ink-soft)]">
        Plan management view — coming soon.
      </p>
    </div>
  )
}
