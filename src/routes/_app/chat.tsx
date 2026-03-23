import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/chat')({
  component: ChatPage,
})

function ChatPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-[var(--sea-ink)]">Chat</h1>
      <p className="mt-2 text-[var(--sea-ink-soft)]">
        Primary operational surface — coming soon.
      </p>
    </div>
  )
}
