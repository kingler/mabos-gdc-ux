interface UserMessageProps {
  content: string
}

export function UserMessage({ content }: UserMessageProps) {
  return (
    <div className="flex justify-end" style={{ animation: 'fadeSlideIn 300ms ease both' }}>
      <div className="bg-[var(--surface-2)] rounded-2xl px-4 py-2.5 max-w-[480px]">
        <p className="text-[15px] leading-relaxed text-[var(--ink)]">{content}</p>
      </div>
    </div>
  )
}
