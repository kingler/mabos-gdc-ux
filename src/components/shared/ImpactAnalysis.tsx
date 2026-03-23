import { AlertTriangle, Info, AlertCircle } from 'lucide-react'
import { cn } from '#/lib/utils'

interface ImpactItem {
  description: string
  severity: 'info' | 'warning' | 'critical'
}

interface ImpactAnalysisProps {
  entityCode: string
  impacts: ImpactItem[]
  onRecalculate?: () => void
  onKeepAsIs?: () => void
}

const severityConfig = {
  info: {
    icon: Info,
    dot: 'bg-blue-500',
    text: 'text-blue-700 dark:text-blue-400',
  },
  warning: {
    icon: AlertTriangle,
    dot: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
  },
  critical: {
    icon: AlertCircle,
    dot: 'bg-red-500',
    text: 'text-red-700 dark:text-red-400',
  },
} as const

export function ImpactAnalysis({
  entityCode,
  impacts,
  onRecalculate,
  onKeepAsIs,
}: ImpactAnalysisProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--line)] bg-[var(--surface)]">
        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <span className="text-sm font-semibold text-[var(--sea-ink)]">
          Impact Analysis — {entityCode}
        </span>
      </div>

      {/* Impacts list */}
      <div className="px-4 py-3 space-y-2">
        {impacts.map((impact, i) => {
          const cfg = severityConfig[impact.severity]
          return (
            <div key={i} className="flex items-start gap-2.5">
              <span
                className={cn(
                  'mt-1.5 h-2 w-2 rounded-full shrink-0',
                  cfg.dot,
                )}
              />
              <span className={cn('text-sm', cfg.text)}>
                {impact.description}
              </span>
            </div>
          )
        })}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-[var(--line)]">
        {onRecalculate && (
          <button
            type="button"
            onClick={onRecalculate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--lagoon)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            Yes, recalculate
          </button>
        )}
        {onKeepAsIs && (
          <button
            type="button"
            onClick={onKeepAsIs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--sea-ink-soft)] hover:bg-[var(--surface-strong)] transition-colors cursor-pointer"
          >
            No, keep as-is
          </button>
        )}
      </div>
    </div>
  )
}
