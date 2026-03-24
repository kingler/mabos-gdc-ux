import { FileText, LayoutGrid, ArrowRight, Check } from 'lucide-react'
import { cn } from '#/lib/utils'
import type { BmcItem } from './BmcBlockStep'

interface ReviewStepProps {
  workspaceData: {
    company: { name: string; industry: string; stage: string }
    mission: { mission: string; vision: string }
    values: string[]
    customerSegments: BmcItem[]
    valuePropositions: BmcItem[]
    channels: BmcItem[]
    customerRelationships: BmcItem[]
    revenueStreams: BmcItem[]
    operations: BmcItem[]
  }
  onGoToStep: (step: number) => void
  onComplete: () => void
}

const BMC_BLOCKS = [
  { key: 'customerSegments' as const, label: 'Customer Segments', step: 3, gridArea: 'cs' },
  { key: 'valuePropositions' as const, label: 'Value Propositions', step: 4, gridArea: 'vp' },
  { key: 'channels' as const, label: 'Channels', step: 5, gridArea: 'ch' },
  { key: 'customerRelationships' as const, label: 'Customer Relationships', step: 6, gridArea: 'cr' },
  { key: 'revenueStreams' as const, label: 'Revenue & Cost', step: 7, gridArea: 'rs' },
  { key: 'operations' as const, label: 'Operations', step: 8, gridArea: 'op' },
]

export function ReviewStep({ workspaceData, onGoToStep, onComplete }: ReviewStepProps) {
  const { company, mission, values } = workspaceData

  return (
    <div className="space-y-8">
      {/* Company Summary */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-1)] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              {company.name || 'Unnamed Company'}
            </h3>
            <p className="mt-0.5 text-sm text-[var(--ink-soft)]">
              {[company.industry, company.stage].filter(Boolean).join(' · ') || 'No details yet'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onGoToStep(0)}
            className="rounded-md px-2.5 py-1 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
          >
            Edit
          </button>
        </div>

        {(mission.mission || mission.vision) && (
          <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-4">
            {mission.mission && (
              <div>
                <span className="text-xs font-medium text-[var(--ink-muted)]">Mission</span>
                <p className="text-sm text-[var(--ink-soft)]">{mission.mission}</p>
              </div>
            )}
            {mission.vision && (
              <div>
                <span className="text-xs font-medium text-[var(--ink-muted)]">Vision</span>
                <p className="text-sm text-[var(--ink-soft)]">{mission.vision}</p>
              </div>
            )}
          </div>
        )}

        {values.length > 0 && (
          <div className="mt-4 border-t border-[var(--line)] pt-4">
            <span className="text-xs font-medium text-[var(--ink-muted)]">Core Values</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {values.map((v) => (
                <span
                  key={v}
                  className="rounded-full border border-[var(--line)] bg-[var(--surface-0)] px-2.5 py-1 text-xs text-[var(--ink-soft)]"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BMC Grid Preview */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-[var(--ink)]">Business Model Canvas</h3>
        <div className="grid grid-cols-3 gap-3">
          {BMC_BLOCKS.map((block) => {
            const items = workspaceData[block.key] as BmcItem[]
            return (
              <button
                key={block.key}
                type="button"
                onClick={() => onGoToStep(block.step)}
                className="flex flex-col rounded-lg border border-[var(--line)] bg-[var(--surface-1)] p-4 text-left transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)]"
              >
                <span className="text-xs font-semibold text-[var(--ink)]">{block.label}</span>
                <span className="mt-1 text-lg font-bold tabular-nums text-[var(--ink)]">
                  {items.length}
                </span>
                <span className="text-xs text-[var(--ink-muted)]">
                  {items.length === 0
                    ? 'No items'
                    : items.length === 1
                      ? '1 item'
                      : `${items.length} items`}
                </span>
                {items.length > 0 && (
                  <div className="mt-2 space-y-0.5">
                    {items.slice(0, 3).map((item) => (
                      <p key={item.id} className="truncate text-xs text-[var(--ink-soft)]">
                        {item.title}
                      </p>
                    ))}
                    {items.length > 3 && (
                      <p className="text-xs text-[var(--ink-muted)]">
                        +{items.length - 3} more
                      </p>
                    )}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--ink)]">Generate Documents</h3>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-5 py-3 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
          >
            <FileText className="h-4 w-4 text-[var(--ink-soft)]" />
            Generate Business Plan
            <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" />
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-5 py-3 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-2)]"
          >
            <LayoutGrid className="h-4 w-4 text-[var(--ink-soft)]" />
            Generate BMC Document
            <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" />
          </button>
        </div>
        <p className="text-xs text-[var(--ink-muted)]">
          Document generation uses AI and may take a moment. You can also generate these later from the dashboard.
        </p>
      </div>

      {/* Complete Setup */}
      <div className="rounded-lg border border-[var(--accent)] bg-[var(--surface-1)] p-5">
        <h3 className="text-sm font-semibold text-[var(--ink)]">Ready to go?</h3>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          Complete the onboarding to access your full workspace. You can always edit your business model later.
        </p>
        <button
          type="button"
          onClick={onComplete}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          <Check className="h-4 w-4" />
          Complete Setup
        </button>
      </div>
    </div>
  )
}
