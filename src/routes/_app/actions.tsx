import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/actions')({
  component: ActionsPage,
})

function ActionsPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-[var(--sea-ink)]">Actions</h1>
      <p className="mt-2 text-[var(--sea-ink-soft)]">
        Action tracking view — coming soon.
      </p>
    </div>
  )
}
