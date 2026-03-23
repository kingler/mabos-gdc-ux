import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/tasks')({
  component: TasksPage,
})

function TasksPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-[var(--sea-ink)]">Tasks</h1>
      <p className="mt-2 text-[var(--sea-ink-soft)]">
        Task management view — coming soon.
      </p>
    </div>
  )
}
