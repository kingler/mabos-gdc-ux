import { useState, useRef, useEffect, useCallback } from 'react'
import { SendHorizontal, Loader2 } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useSendMessage } from '#/lib/hooks/use-chat'

interface ChatInputProps {
  threadId: string
  onSendComplete?: () => void
  onSendingChange?: (isSending: boolean) => void
}

export function ChatInput({ threadId, onSendComplete, onSendingChange }: ChatInputProps) {
  const [content, setContent] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const mutation = useSendMessage()
  const canSend = content.trim().length > 0 && !mutation.isPending

  // Notify parent about sending state changes
  useEffect(() => {
    onSendingChange?.(mutation.isPending)
  }, [mutation.isPending, onSendingChange])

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
    <div className="shrink-0 border-t border-[var(--line)] bg-[var(--surface-1)] px-4 py-3">
      {mutation.isPending && (
        <div className="mb-2 flex items-center gap-2 text-xs text-[var(--ink-soft)]">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>Agent is thinking...</span>
        </div>
      )}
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
            'flex-1 resize-none rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2',
            'text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]',
            'focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 focus:border-[var(--accent)]',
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
              ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent)]'
              : 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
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
        <p className="mt-1 text-xs text-[var(--ink-soft)]">
          Failed to send message. Please try again.
        </p>
      )}
    </div>
  )
}
