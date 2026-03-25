import { useState, useRef, useCallback } from 'react'

interface OnboardingInputProps {
  onSend: (message: string) => void
  disabled?: boolean
  placeholder?: string
}

export function OnboardingInput({
  onSend,
  disabled = false,
  placeholder = 'Message Neo...',
}: OnboardingInputProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleInput = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }, [])

  function handleSend() {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="border-t border-[var(--line)] bg-[var(--surface-0)] px-4 py-3">
      <div className="max-w-[700px] mx-auto flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            handleInput()
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className="flex-1 resize-none border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm text-[var(--ink)] bg-[var(--surface-0)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--line-strong)] transition-colors disabled:opacity-50"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--ink)] text-[var(--surface-0)] hover:opacity-90 transition-opacity disabled:opacity-30"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M8 14V2M8 2L3 7M8 2L13 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
