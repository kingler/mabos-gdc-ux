import { useState, useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Plus, MessageSquare, Trash2, Loader2 } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useChatThreads, useCreateThread, useDeleteThread } from '#/lib/hooks/use-chat'
import { ChatThread, ChatInput } from '#/components/chat'

export const Route = createFileRoute('/_app/chat')({
  component: ChatPage,
})

function formatRelativeTime(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return new Date(timestamp).toLocaleDateString()
}

function ChatPage() {
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)
  const { data: threads, isLoading: threadsLoading } = useChatThreads()
  const createThread = useCreateThread()
  const deleteThread = useDeleteThread()

  // Auto-select first thread on load
  useEffect(() => {
    if (!activeThreadId && threads && threads.length > 0) {
      setActiveThreadId(threads[0].id)
    }
  }, [activeThreadId, threads])

  // If active thread was deleted, clear selection
  useEffect(() => {
    if (activeThreadId && threads && !threads.find((t) => t.id === activeThreadId)) {
      setActiveThreadId(threads.length > 0 ? threads[0].id : null)
    }
  }, [activeThreadId, threads])

  function handleNewChat() {
    createThread.mutate('New conversation', {
      onSuccess: (thread) => {
        if (thread) {
          setActiveThreadId(thread.id)
        }
      },
    })
  }

  function handleDeleteThread(id: string) {
    deleteThread.mutate(id)
  }

  return (
    <div className="flex h-full">
      {/* Left panel — Thread list */}
      <div className="flex w-[280px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--surface)]">
        {/* New chat button */}
        <div className="shrink-0 border-b border-[var(--line)] p-3">
          <button
            type="button"
            onClick={handleNewChat}
            disabled={createThread.isPending}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              'bg-[var(--lagoon)] text-white hover:bg-[var(--lagoon-deep)]',
              'disabled:opacity-50',
            )}
          >
            {createThread.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            New Chat
          </button>
        </div>

        {/* Thread list */}
        <div className="flex-1 overflow-y-auto">
          {threadsLoading ? (
            <div className="space-y-1 p-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse rounded-lg p-3">
                  <div className="h-4 w-3/4 rounded bg-[var(--surface-strong)]" />
                  <div className="mt-1.5 h-3 w-1/3 rounded bg-[var(--surface-strong)]" />
                </div>
              ))}
            </div>
          ) : !threads || threads.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <MessageSquare className="h-8 w-8 text-[var(--sea-ink-soft)] opacity-40" />
              <p className="mt-2 text-xs text-[var(--sea-ink-soft)]">No conversations yet</p>
            </div>
          ) : (
            <div className="space-y-0.5 p-2">
              {threads.map((thread) => (
                <div
                  key={thread.id}
                  className="group relative"
                >
                  <button
                    type="button"
                    onClick={() => setActiveThreadId(thread.id)}
                    className={cn(
                      'flex w-full flex-col rounded-lg px-3 py-2.5 text-left transition-colors',
                      activeThreadId === thread.id
                        ? 'bg-[rgba(79,184,178,0.12)] text-[var(--lagoon-deep)]'
                        : 'text-[var(--sea-ink)] hover:bg-[var(--surface-strong)]',
                    )}
                  >
                    <span className="truncate text-sm font-medium">
                      {thread.title}
                    </span>
                    <span className="mt-0.5 text-xs text-[var(--sea-ink-soft)]">
                      {formatRelativeTime(thread.updatedAt)}
                    </span>
                  </button>

                  {/* Delete button — shown on hover */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteThread(thread.id)
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 hidden rounded-md p-1 text-[var(--sea-ink-soft)] hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-900/20 dark:hover:text-red-400 group-hover:block transition-colors"
                    title="Delete thread"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right panel — Active chat */}
      <div className="flex flex-1 flex-col min-w-0">
        {activeThreadId ? (
          <>
            <ChatThread threadId={activeThreadId} />
            <ChatInput threadId={activeThreadId} />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <div className="text-center space-y-3">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--surface-strong)]">
                <MessageSquare className="h-8 w-8 text-[var(--sea-ink-soft)]" />
              </div>
              <div>
                <p className="text-base font-medium text-[var(--sea-ink)]">
                  Welcome to GDC Chat
                </p>
                <p className="mt-1 text-sm text-[var(--sea-ink-soft)]">
                  Select a thread or start a new chat to begin
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
