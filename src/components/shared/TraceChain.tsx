import { cn } from '#/lib/utils'

interface TraceNode {
  icon: string
  code: string
  label: string
  type: string
}

interface TraceChainProps {
  nodes: TraceNode[]
  currentIndex: number
  onNodeClick?: (index: number) => void
}

export function TraceChain({ nodes, currentIndex, onNodeClick }: TraceChainProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3">
      <div className="relative">
        {nodes.map((node, i) => {
          const isCurrent = i === currentIndex
          const isLast = i === nodes.length - 1

          return (
            <div key={`${node.code}-${i}`} className="relative flex">
              {/* Vertical connector line */}
              <div className="flex flex-col items-center mr-3 w-4">
                <div
                  className={cn(
                    'h-2.5 w-2.5 rounded-full shrink-0 mt-1.5',
                    isCurrent
                      ? 'bg-[var(--accent)]'
                      : 'border-2 border-[var(--line)] bg-[var(--surface-1)]',
                  )}
                />
                {!isLast && (
                  <div className="w-px flex-1 border-l-2 border-dashed border-[var(--line)]" />
                )}
              </div>

              {/* Node content */}
              <button
                type="button"
                onClick={() => onNodeClick?.(i)}
                className={cn(
                  'flex items-center gap-2 text-left w-full rounded-lg px-2 py-1.5 mb-0.5 transition-colors cursor-pointer',
                  isCurrent
                    ? 'bg-[var(--surface-2)]'
                    : 'hover:bg-[var(--surface-1)]',
                )}
              >
                <span className="text-base leading-none">{node.icon}</span>
                <span
                  className={cn(
                    'text-xs font-semibold',
                    isCurrent
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--ink-soft)]',
                  )}
                >
                  {node.code}
                </span>
                <span
                  className={cn(
                    'text-sm truncate',
                    isCurrent
                      ? 'text-[var(--ink)] font-medium'
                      : 'text-[var(--ink-soft)]',
                  )}
                >
                  {node.label}
                </span>
                {isCurrent && (
                  <span className="ml-auto text-[var(--accent)] text-xs shrink-0">
                    &#9664;
                  </span>
                )}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
