import { useEffect, useRef } from 'react'
import { MessageSquare } from 'lucide-react'
import { useChatThread } from '#/lib/hooks/use-chat'
import { ChatMessage } from './ChatMessage'
import { TypingIndicator } from './TypingIndicator'

interface ChatThreadProps {
  threadId: string
  isSending?: boolean
}

function SkeletonMessage() {
  return (
    <div className="flex gap-3 px-4 py-3 animate-pulse">
      <div className="h-8 w-8 shrink-0 rounded-full bg-[var(--surface-2)]" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-20 rounded bg-[var(--surface-2)]" />
        <div className="h-4 w-3/4 rounded bg-[var(--surface-2)]" />
        <div className="h-4 w-1/2 rounded bg-[var(--surface-2)]" />
      </div>
    </div>
  )
}

export function ChatThread({ threadId, isSending }: ChatThreadProps) {
  const { data: thread, isLoading, error } = useChatThread(threadId)
  const scrollRef = useRef<HTMLDivElement>(null)
  const messageCount = thread?.messages?.length ?? 0

  // Auto-scroll to bottom when new messages arrive or when sending starts
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messageCount, isSending])

  if (isLoading) {
    return (
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <SkeletonMessage />
        <SkeletonMessage />
        <SkeletonMessage />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-sm text-[var(--ink-soft)]">Failed to load conversation</p>
          <p className="text-xs text-[var(--ink-soft)]">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    )
  }

  if (!thread || !thread.messages || thread.messages.length === 0) {
    return (
      <div ref={scrollRef} className="flex flex-1 items-center justify-center">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)]">
            <MessageSquare className="h-6 w-6 text-[var(--ink-soft)]" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">
              Start a conversation
            </p>
            <p className="text-xs text-[var(--ink-soft)] mt-1">
              Type a message below to get started
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto">
      <div className="divide-y divide-[var(--line)]/50">
        {thread.messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} threadId={threadId} />
        ))}
      </div>
      {isSending && <TypingIndicator />}
    </div>
  )
}
