import { Sparkles } from 'lucide-react'
import { cn } from '#/lib/utils'

export interface MissionData {
  mission: string
  vision: string
}

interface MissionStepProps {
  data: MissionData
  onChange: (data: MissionData) => void
}

const textareaClass =
  'w-full rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none focus:ring-1 focus:ring-[var(--line-strong)] resize-none'

export function MissionStep({ data, onChange }: MissionStepProps) {
  function update(field: keyof MissionData, value: string) {
    onChange({ ...data, [field]: value })
  }

  return (
    <div className="space-y-8">
      {/* Mission Statement */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-semibold text-[var(--ink)]">
            Mission Statement
          </label>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
            title="Generate with AI"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate
          </button>
        </div>
        <textarea
          value={data.mission}
          onChange={(e) => update('mission', e.target.value)}
          placeholder="e.g. To empower small businesses with affordable AI-driven tools that simplify operations and accelerate growth."
          rows={4}
          maxLength={500}
          className={textareaClass}
        />
        <div className="mt-1 flex items-center justify-between">
          <p className="text-xs text-[var(--ink-muted)]">
            What is your company's fundamental purpose?
          </p>
          <span
            className={cn(
              'text-xs tabular-nums',
              data.mission.length > 450 ? 'text-red-500' : 'text-[var(--ink-muted)]',
            )}
          >
            {data.mission.length}/500
          </span>
        </div>
      </div>

      {/* Vision Statement */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-semibold text-[var(--ink)]">
            Vision Statement
          </label>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
            title="Generate with AI"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate
          </button>
        </div>
        <textarea
          value={data.vision}
          onChange={(e) => update('vision', e.target.value)}
          placeholder="e.g. A world where every entrepreneur has access to enterprise-grade business intelligence, regardless of company size."
          rows={4}
          maxLength={500}
          className={textareaClass}
        />
        <div className="mt-1 flex items-center justify-between">
          <p className="text-xs text-[var(--ink-muted)]">
            What future are you working to create?
          </p>
          <span
            className={cn(
              'text-xs tabular-nums',
              data.vision.length > 450 ? 'text-red-500' : 'text-[var(--ink-muted)]',
            )}
          >
            {data.vision.length}/500
          </span>
        </div>
      </div>
    </div>
  )
}
