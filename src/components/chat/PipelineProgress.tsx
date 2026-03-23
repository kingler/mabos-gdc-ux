import { cn } from '#/lib/utils'
import { Check, X, Minus, Circle } from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface PipelineStage {
  id: string
  label: string
  description?: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped'
  duration?: string
  output?: string
}

export interface PipelineProgressProps {
  title: string
  stages: PipelineStage[]
  currentStageIndex: number
  totalDuration?: string
}

// ─── Stage Icon ─────────────────────────────────────────────────────────────

function StageIcon({ status }: { status: PipelineStage['status'] }) {
  switch (status) {
    case 'completed':
      return (
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
          <Check className="h-3 w-3 text-green-600 dark:text-green-400" />
        </div>
      )
    case 'running':
      return (
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] pipeline-pulse">
          <Circle className="h-2.5 w-2.5 fill-white text-white dark:fill-black dark:text-black" />
        </div>
      )
    case 'failed':
      return (
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
          <X className="h-3 w-3 text-red-600 dark:text-red-400" />
        </div>
      )
    case 'skipped':
      return (
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)]">
          <Minus className="h-3 w-3 text-[var(--ink-muted)]" />
        </div>
      )
    case 'pending':
    default:
      return (
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[var(--line)] bg-[var(--surface-1)]">
          <Circle className="h-2 w-2 text-[var(--ink-muted)]" />
        </div>
      )
  }
}

// ─── Dots separator ─────────────────────────────────────────────────────────

function DotSeparator() {
  return (
    <span className="flex-1 border-b border-dotted border-[var(--line)] mx-2 self-end mb-1" />
  )
}

// ─── Pipeline Progress ──────────────────────────────────────────────────────

export function PipelineProgress({
  title,
  stages,
  currentStageIndex,
  totalDuration,
}: PipelineProgressProps) {
  const completedCount = stages.filter(
    (s) => s.status === 'completed',
  ).length

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-1)] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--surface-2)]">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[var(--ink)]">
            {title}
          </span>
          {totalDuration && (
            <span className="text-xs text-[var(--ink-muted)] font-mono">
              {totalDuration}
            </span>
          )}
        </div>
      </div>

      {/* Stages */}
      <div className="px-4 py-3">
        {stages.map((stage, i) => {
          const isLast = i === stages.length - 1

          return (
            <div key={stage.id} className="relative flex">
              {/* Left rail: icon + connecting line */}
              <div className="flex flex-col items-center mr-3 w-5">
                <StageIcon status={stage.status} />
                {!isLast && (
                  <div
                    className={cn(
                      'w-px flex-1 min-h-[16px]',
                      stage.status === 'completed'
                        ? 'bg-green-300 dark:bg-green-800'
                        : 'border-l-2 border-[var(--line)]',
                    )}
                  />
                )}
              </div>

              {/* Stage content */}
              <div className={cn('flex-1 pb-3', isLast && 'pb-0')}>
                {/* Label row */}
                <div className="flex items-center">
                  <span
                    className={cn(
                      'text-sm font-medium',
                      stage.status === 'completed' && 'text-[var(--ink)]',
                      stage.status === 'running' && 'text-[var(--ink)] font-semibold',
                      stage.status === 'failed' && 'text-red-600 dark:text-red-400',
                      stage.status === 'skipped' &&
                        'text-[var(--ink-muted)] line-through',
                      stage.status === 'pending' && 'text-[var(--ink-soft)]',
                    )}
                  >
                    Stage {i + 1}: {stage.label}
                  </span>
                  {stage.duration && (
                    <>
                      <DotSeparator />
                      <span className="text-xs font-mono text-[var(--ink-muted)] shrink-0">
                        {stage.duration}
                      </span>
                    </>
                  )}
                </div>

                {/* Output / description */}
                {(stage.output || stage.description) && (
                  <p
                    className={cn(
                      'text-xs mt-0.5',
                      stage.status === 'pending'
                        ? 'text-[var(--ink-muted)]'
                        : 'text-[var(--ink-soft)]',
                    )}
                  >
                    {stage.output ?? stage.description}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-[var(--line)] bg-[var(--surface-2)]">
        <span className="text-xs text-[var(--ink-soft)]">
          {completedCount} of {stages.length} stages complete
        </span>
      </div>
    </div>
  )
}
