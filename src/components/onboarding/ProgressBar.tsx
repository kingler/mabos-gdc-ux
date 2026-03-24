import { cn } from '#/lib/utils'

interface ProgressBarProps {
  currentStep: number
  totalSteps: number
  stepTitles: string[]
}

export function ProgressBar({ currentStep, totalSteps, stepTitles }: ProgressBarProps) {
  const progress = ((currentStep + 1) / totalSteps) * 100

  return (
    <div className="flex items-center gap-4">
      {/* Step label */}
      <span className="shrink-0 text-xs font-medium text-[var(--ink-soft)]">
        Step {currentStep + 1} of {totalSteps}
      </span>

      {/* Dot indicators */}
      <div className="flex items-center gap-1.5">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-2 w-2 rounded-full transition-all duration-300',
              i < currentStep
                ? 'bg-[var(--accent)]'
                : i === currentStep
                  ? 'bg-[var(--accent)] animate-[pulse-dot_2s_ease-in-out_infinite]'
                  : 'bg-[var(--surface-3)]',
            )}
            title={stepTitles[i]}
          />
        ))}
      </div>

      {/* Percentage */}
      <span className="shrink-0 text-xs tabular-nums text-[var(--ink-muted)]">
        {Math.round(progress)}%
      </span>
    </div>
  )
}
