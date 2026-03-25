import {
  Building2,
  Telescope,
  Target,
  Gem,
  BarChart3,
  Lightbulb,
  Radio,
  Coins,
} from 'lucide-react'
import type { ComponentType } from 'react'

const STEPS: Array<{ num: number; icon: ComponentType<{ className?: string }>; label: string }> = [
  { num: 1, icon: Building2, label: 'Company Overview' },
  { num: 2, icon: Telescope, label: 'Vision Statement' },
  { num: 3, icon: Target, label: 'Mission Statement' },
  { num: 4, icon: Gem, label: 'Core Values' },
  { num: 5, icon: BarChart3, label: 'Business Model Canvas — Customer Segments' },
  { num: 6, icon: Lightbulb, label: 'Business Model Canvas — Value Propositions' },
  { num: 7, icon: Radio, label: 'Business Model Canvas — Channels & Relationships' },
  { num: 8, icon: Coins, label: 'Business Model Canvas — Revenue, Resources, Activities, Partners & Costs' },
]

export function StepsOverview() {
  return (
    <div className="border border-[var(--line)] rounded-xl p-6 bg-[var(--surface-1)] max-w-lg">
      <h3 className="text-sm font-semibold text-[var(--ink)] mb-4">
        MABOS Initialization Steps
      </h3>
      <div className="space-y-2.5">
        {STEPS.map((step) => {
          const Icon = step.icon
          return (
            <div key={step.num} className="flex items-center gap-3">
              <span className="text-xs font-medium text-[var(--ink-muted)] w-5 text-right">
                {step.num}
              </span>
              <span className="inline-flex text-[var(--ink-soft)]"><Icon className="h-4 w-4" /></span>
              <span className="text-sm text-[var(--ink)]">{step.label}</span>
            </div>
          )
        })}
      </div>
      <div className="mt-4 pt-3 border-t border-[var(--line)] text-xs text-[var(--ink-muted)]">
        Business Plan & BMC Document are generated automatically at the end.
      </div>
    </div>
  )
}
