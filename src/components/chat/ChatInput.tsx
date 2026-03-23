import { useState, useRef, useEffect, useCallback } from 'react'
import { SendHorizontal, Loader2 } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useSendMessage } from '#/lib/hooks/use-chat'

interface ChatInputProps {
  threadId: string
  onSendComplete?: () => void
}

export function ChatInput({ threadId, onSendComplete }: ChatInputProps) {
  const [content, setContent] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const mutation = useSendMessage()
  const canSend = content.trim().length > 0 && !mutation.isPending

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus()
  }, [threadId])

  // Auto-resize textarea
  const autoResize = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    const lineHeight = 24 // ~1.5rem
    const maxHeight = lineHeight * 6
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`
  }, [])

  useEffect(() => {
    autoResize()
  }, [content, autoResize])

  function handleSend() {
    if (!canSend) return
    const trimmed = content.trim()
    setContent('')
    mutation.mutate(
      { threadId, content: trimmed },
      {
        onSuccess: () => {
          onSendComplete?.()
        },
      },
    )
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="shrink-0 border-t border-[var(--line)] bg-[var(--surface)] px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          disabled={mutation.isPending}
          rows={1}
          className={cn(
            'flex-1 resize-none rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-3 py-2',
            'text-sm text-[var(--sea-ink)] placeholder:text-[var(--sea-ink-soft)]',
            'focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)]/40 focus:border-[var(--lagoon)]',
            'transition-colors',
            'disabled:opacity-50',
          )}
          style={{ maxHeight: '144px' }} // 6 lines * 24px
        />

        <button
          type="button"
          onClick={handleSend}
          disabled={!canSend}
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
            canSend
              ? 'bg-[var(--lagoon)] text-white hover:bg-[var(--lagoon-deep)]'
              : 'bg-[var(--surface-strong)] text-[var(--sea-ink-soft)]',
          )}
          title="Send message"
        >
          {mutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <SendHorizontal className="h-4 w-4" />
          )}
        </button>
      </div>

      {mutation.isError && (
        <p className="mt-1 text-xs text-red-500">
          Failed to send message. Please try again.
        </p>
      )}
    </div>
  )
}
