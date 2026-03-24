import { useState, useRef, useEffect } from 'react'
import { SendHorizontal, Bot } from 'lucide-react'
import { cn } from '#/lib/utils'

interface OnboardingChatProps {
  stepTitle: string
  stepDescription: string
}

const WELCOME_MESSAGES = [
  {
    role: 'assistant' as const,
    content:
      "Welcome to GDC! I'm your AI assistant and I'll help you set up your business model. Let's walk through each section together — I can suggest ideas, refine your inputs, or answer any questions along the way.",
  },
  {
    role: 'assistant' as const,
    content:
      "Start by filling in the form on the left. If you need help at any step, just ask me here or click the ✦ buttons for AI suggestions.",
  },
]

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export function OnboardingChat({ stepTitle, stepDescription }: OnboardingChatProps) {
  const [messages, setMessages] = useState<Message[]>(WELCOME_MESSAGES)
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSend() {
    const trimmed = input.trim()
    if (!trimmed) return

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }])
    setInput('')

    // Placeholder: echo back a helpful response
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `I see you're working on "${stepTitle}". ${stepDescription} — I'll be able to help with AI suggestions once the agent backend is connected. For now, fill out the form and I'll be here when you need me!`,
        },
      ])
    }, 800)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="shrink-0 border-b border-[var(--line)] px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--surface-2)]">
            <Bot className="h-4 w-4 text-[var(--ink-soft)]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">AI Assistant</p>
            <p className="text-xs text-[var(--ink-muted)]">Onboarding helper</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={cn(
              'flex',
              msg.role === 'user' ? 'justify-end' : 'justify-start',
            )}
          >
            <div
              className={cn(
                'max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--surface-2)] text-[var(--ink)]',
              )}
            >
              {msg.content}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-[var(--line)] px-4 py-3">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask for help..."
            rows={1}
            className={cn(
              'flex-1 resize-none rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2',
              'text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]',
              'focus:border-[var(--line-strong)] focus:outline-none focus:ring-1 focus:ring-[var(--line-strong)]',
            )}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!input.trim()}
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
              input.trim()
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
            )}
            title="Send message"
          >
            <SendHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
