import type { ReactNode } from 'react'

interface NeoMessageProps {
  content: string
  component?: ReactNode
}

export function NeoMessage({ content, component }: NeoMessageProps) {
  return (
    <div className="flex gap-3 max-w-[620px]" style={{ animation: 'fadeSlideIn 400ms ease both' }}>
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-[var(--ink)] text-[var(--surface-0)] flex items-center justify-center text-sm font-semibold shrink-0 mt-0.5">
        N
      </div>

      <div className="flex-1 min-w-0">
        {/* Name line */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-medium text-[var(--ink)]">Neo</span>
          <span className="text-xs text-[var(--ink-muted)]">Business Assistant</span>
        </div>

        {/* Message text */}
        <div
          className="text-[15px] leading-relaxed text-[var(--ink)]"
          dangerouslySetInnerHTML={{
            __html: content
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
              .replace(/\n/g, '<br />'),
          }}
        />

        {/* Optional component slot */}
        {component && <div className="mt-4">{component}</div>}
      </div>
    </div>
  )
}
