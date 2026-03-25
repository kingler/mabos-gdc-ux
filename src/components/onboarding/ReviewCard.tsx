interface BmcItem {
  title: string
  description: string
}

interface ReviewCardProps {
  companyName: string
  industry: string
  vision: string
  mission: string
  values: string[]
  bmcBlocks: Record<string, BmcItem[]>
  onComplete: () => void
}

const BMC_LABELS: Record<string, string> = {
  customer_segments: 'Customer Segments',
  value_propositions: 'Value Propositions',
  channels: 'Channels',
  customer_relationships: 'Customer Relationships',
  revenue_streams: 'Revenue Streams',
  key_resources: 'Key Resources',
  key_activities: 'Key Activities',
  key_partners: 'Key Partners',
  cost_structure: 'Cost Structure',
}

export function ReviewCard({
  companyName,
  industry,
  vision,
  mission,
  values,
  bmcBlocks,
  onComplete,
}: ReviewCardProps) {
  return (
    <div className="border border-[var(--line)] rounded-xl p-6 bg-[var(--surface-0)] max-w-lg">
      {/* Header */}
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-[var(--ink)]">{companyName}</h3>
        <p className="text-sm text-[var(--ink-soft)]">{industry}</p>
      </div>

      {/* Vision & Mission */}
      <div className="space-y-3 mb-5">
        <div>
          <div className="text-xs font-medium text-[var(--ink-muted)] uppercase tracking-wide mb-1">
            Vision
          </div>
          <p className="text-sm text-[var(--ink)] leading-relaxed">{vision}</p>
        </div>
        <div>
          <div className="text-xs font-medium text-[var(--ink-muted)] uppercase tracking-wide mb-1">
            Mission
          </div>
          <p className="text-sm text-[var(--ink)] leading-relaxed">{mission}</p>
        </div>
        {values.length > 0 && (
          <div>
            <div className="text-xs font-medium text-[var(--ink-muted)] uppercase tracking-wide mb-1">
              Values
            </div>
            <div className="flex flex-wrap gap-1.5">
              {values.map((v, i) => (
                <span
                  key={i}
                  className="inline-block bg-[var(--surface-2)] text-[var(--ink)] text-xs px-2.5 py-0.5 rounded-full"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BMC Grid */}
      <div className="border-t border-[var(--line)] pt-4 mb-5">
        <div className="text-xs font-medium text-[var(--ink-muted)] uppercase tracking-wide mb-3">
          Business Model Canvas
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(BMC_LABELS).map(([key, label]) => {
            const items = bmcBlocks[key] || []
            return (
              <div
                key={key}
                className="border border-[var(--line)] rounded-lg p-2 text-center"
              >
                <div className="text-[11px] text-[var(--ink-soft)] truncate">{label}</div>
                <div className="text-lg font-semibold text-[var(--ink)] mt-0.5">
                  {items.length}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <div className="text-xs text-[var(--ink-muted)] mb-3">
          Your Business Plan and BMC Canvas documents will be generated automatically.
        </div>
        <button
          type="button"
          onClick={onComplete}
          className="w-full bg-[var(--ink)] text-[var(--surface-0)] rounded-lg px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Complete Setup →
        </button>
      </div>
    </div>
  )
}
