import { Sparkles } from 'lucide-react'
import { cn } from '#/lib/utils'

const COMPANY_STAGES = [
  { value: 'idea', label: 'Idea', description: 'Pre-revenue, still validating' },
  { value: 'startup', label: 'Startup', description: 'Building product, early revenue' },
  { value: 'growth', label: 'Growth', description: 'Scaling operations and team' },
  { value: 'mature', label: 'Mature', description: 'Established, optimizing' },
] as const

export interface CompanyData {
  name: string
  industry: string
  stage: string
  website: string
  foundedYear: string
}

interface CompanyStepProps {
  data: CompanyData
  onChange: (data: CompanyData) => void
}

const inputClass =
  'w-full rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--line-strong)] focus:outline-none focus:ring-1 focus:ring-[var(--line-strong)]'

export function CompanyStep({ data, onChange }: CompanyStepProps) {
  function update(field: keyof CompanyData, value: string) {
    onChange({ ...data, [field]: value })
  }

  return (
    <div className="space-y-6">
      {/* Company Name */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
          Company Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={data.name}
          onChange={(e) => update('name', e.target.value)}
          placeholder="e.g. Acme Corp"
          className={inputClass}
        />
      </div>

      {/* Industry */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
          Industry
        </label>
        <div className="relative">
          <input
            type="text"
            value={data.industry}
            onChange={(e) => update('industry', e.target.value)}
            placeholder="e.g. SaaS, E-commerce, Healthcare"
            className={cn(inputClass, 'pr-10')}
          />
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
            title="AI suggest industry"
          >
            <Sparkles className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          The AI can suggest industries based on your company name
        </p>
      </div>

      {/* Company Stage */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[var(--ink)]">
          Company Stage
        </label>
        <div className="grid grid-cols-2 gap-3">
          {COMPANY_STAGES.map((stage) => (
            <button
              key={stage.value}
              type="button"
              onClick={() => update('stage', stage.value)}
              className={cn(
                'flex flex-col rounded-lg border px-4 py-3 text-left transition-colors',
                data.stage === stage.value
                  ? 'border-[var(--accent)] bg-[var(--surface-2)]'
                  : 'border-[var(--line)] bg-[var(--surface-0)] hover:border-[var(--line-strong)]',
              )}
            >
              <span className="text-sm font-medium text-[var(--ink)]">{stage.label}</span>
              <span className="mt-0.5 text-xs text-[var(--ink-soft)]">{stage.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Website */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
          Website <span className="text-xs font-normal text-[var(--ink-muted)]">(optional)</span>
        </label>
        <input
          type="url"
          value={data.website}
          onChange={(e) => update('website', e.target.value)}
          placeholder="https://example.com"
          className={inputClass}
        />
      </div>

      {/* Founded Year */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-[var(--ink)]">
          Founded Year <span className="text-xs font-normal text-[var(--ink-muted)]">(optional)</span>
        </label>
        <input
          type="number"
          value={data.foundedYear}
          onChange={(e) => update('foundedYear', e.target.value)}
          placeholder="2024"
          min="1900"
          max="2030"
          className={cn(inputClass, 'w-32')}
        />
      </div>
    </div>
  )
}
