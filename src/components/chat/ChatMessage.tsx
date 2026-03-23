import { User, Bot } from 'lucide-react'
import { cn } from '#/lib/utils'
import { ComponentRenderer } from './ComponentRenderer'
import { ErrorBoundary } from '#/components/shared/ErrorBoundary'
import type { ChatMessage as ChatMessageType, ChatComponent } from '#/server/db/schema'

interface ChatMessageProps {
  message: ChatMessageType & { components?: ChatComponent[] }
  threadId?: string
}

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

export function ChatMessage({ message, threadId }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const isAssistant = message.role === 'assistant'

  return (
    <div
      className={cn(
        'flex gap-3 px-4 py-3 animate-[fadeSlideIn_0.3s_ease-out]',
        isUser && 'bg-[var(--surface-2)]/40',
      )}
    >
      {/* Role indicator */}
      <div className="shrink-0 pt-0.5">
        {isUser ? (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-2)] border border-[var(--line)]">
            <User className="h-4 w-4 text-[var(--ink-soft)]" />
          </div>
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-white">
            <Bot className="h-4 w-4" />
          </div>
        )}
      </div>

      {/* Content area */}
      <div className="min-w-0 flex-1 space-y-2">
        {/* Role label */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--ink)]">
            {isUser ? 'You' : isAssistant ? 'Agent' : 'System'}
          </span>
          <span className="text-xs text-[var(--ink-soft)]">
            {formatRelativeTime(message.createdAt)}
          </span>
        </div>

        {/* Markdown content (simple whitespace-preserving) */}
        <div className="text-sm leading-relaxed text-[var(--ink)] whitespace-pre-wrap break-words">
          {message.contentMarkdown}
        </div>

        {/* Embedded components */}
        {message.components && message.components.length > 0 && (
          <div className="space-y-2 pt-1">
            {message.components.map((comp) => (
              <ErrorBoundary key={comp.id}>
                <ComponentRenderer component={comp} threadId={threadId} />
              </ErrorBoundary>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
