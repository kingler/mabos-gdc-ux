import { useState, useEffect } from 'react'
import { Pencil, X, Check, Globe, Calendar, Tag } from 'lucide-react'
import { cn } from '#/lib/utils'
import {
  useWorkspace,
  useUpdateWorkspace,
  useSaveMissionVision,
} from '#/lib/hooks/use-workspace'

const STAGE_LABELS: Record<string, string> = {
  idea: 'Idea',
  startup: 'Startup',
  growth: 'Growth',
  mature: 'Mature',
}

const STAGE_COLORS: Record<string, string> = {
  idea: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
  startup: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
  growth: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
  mature: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
}

export function CompanyProfile() {
  const { data: workspace, isLoading } = useWorkspace()
  const updateWorkspace = useUpdateWorkspace()
  const saveMission = useSaveMissionVision()

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    companyName: '',
    industry: '',
    stage: '',
    website: '',
    foundedYear: '',
    mission: '',
    vision: '',
    values: '',
  })

  useEffect(() => {
    if (workspace) {
      const values = workspace.mission?.valuesJson
        ? (() => {
            try {
              const parsed = JSON.parse(workspace.mission.valuesJson)
              return Array.isArray(parsed) ? parsed.join(', ') : ''
            } catch {
              return ''
            }
          })()
        : ''

      setForm({
        companyName: workspace.companyName || '',
        industry: workspace.industry || '',
        stage: workspace.stage || '',
        website: workspace.website || '',
        foundedYear: workspace.foundedYear?.toString() || '',
        mission: workspace.mission?.statement || '',
        vision: workspace.mission?.vision || '',
        values,
      })
    }
  }, [workspace])

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 rounded bg-[var(--surface-2)]" />
        <div className="h-4 w-48 rounded bg-[var(--surface-2)]" />
        <div className="h-24 rounded bg-[var(--surface-2)]" />
        <div className="h-24 rounded bg-[var(--surface-2)]" />
      </div>
    )
  }

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--ink-muted)]">
        <p className="text-lg font-medium">No workspace found</p>
        <p className="mt-1 text-sm">Complete onboarding to set up your company profile.</p>
      </div>
    )
  }

  const coreValues: string[] = workspace.mission?.valuesJson
    ? (() => {
        try {
          const parsed = JSON.parse(workspace.mission.valuesJson)
          return Array.isArray(parsed) ? parsed : []
        } catch {
          return []
        }
      })()
    : []

  async function handleSave() {
    if (!workspace) return

    await updateWorkspace.mutateAsync({
      id: workspace.id,
      updates: {
        companyName: form.companyName,
        industry: form.industry,
        stage: form.stage,
        website: form.website || undefined,
        foundedYear: form.foundedYear ? parseInt(form.foundedYear, 10) : undefined,
      },
    })

    if (form.mission || form.vision) {
      const valuesArray = form.values
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)

      await saveMission.mutateAsync({
        workspaceId: workspace.id,
        statement: form.mission,
        vision: form.vision || undefined,
        valuesJson: valuesArray.length > 0 ? JSON.stringify(valuesArray) : undefined,
      })
    }

    setEditing(false)
  }

  return (
    <div className="space-y-8">
      {/* Header with edit toggle */}
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              type="text"
              value={form.companyName}
              onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
              className="w-full border-b-2 border-[var(--accent)] bg-transparent text-2xl font-bold text-[var(--ink)] outline-none"
              placeholder="Company name"
            />
          ) : (
            <h2 className="text-2xl font-bold text-[var(--ink)]">
              {workspace.companyName}
            </h2>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {workspace.industry && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--ink-soft)]">
                {workspace.industry}
              </span>
            )}
            {workspace.stage && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium',
                  STAGE_COLORS[workspace.stage] || 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
                )}
              >
                {STAGE_LABELS[workspace.stage] || workspace.stage}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => {
            if (editing) {
              handleSave()
            } else {
              setEditing(true)
            }
          }}
          disabled={updateWorkspace.isPending || saveMission.isPending}
          className={cn(
            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
            editing
              ? 'bg-[var(--accent)] text-white hover:opacity-90'
              : 'border border-[var(--line)] text-[var(--ink-soft)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]',
          )}
        >
          {editing ? (
            <>
              <Check className="h-4 w-4" />
              Save
            </>
          ) : (
            <>
              <Pencil className="h-4 w-4" />
              Edit
            </>
          )}
        </button>

        {editing && (
          <button
            onClick={() => setEditing(false)}
            className="ml-2 flex items-center gap-1 rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        )}
      </div>

      {/* Details row */}
      {(workspace.website || workspace.foundedYear || editing) && (
        <div className="flex flex-wrap gap-6">
          {editing ? (
            <>
              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--ink-muted)]">Industry</span>
                <input
                  type="text"
                  value={form.industry}
                  onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                  className="block w-48 rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  placeholder="e.g., Technology"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--ink-muted)]">Stage</span>
                <select
                  value={form.stage}
                  onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value }))}
                  className="block w-36 rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="idea">Idea</option>
                  <option value="startup">Startup</option>
                  <option value="growth">Growth</option>
                  <option value="mature">Mature</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--ink-muted)]">Website</span>
                <input
                  type="text"
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                  className="block w-56 rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  placeholder="https://..."
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--ink-muted)]">Founded year</span>
                <input
                  type="number"
                  value={form.foundedYear}
                  onChange={(e) => setForm((f) => ({ ...f, foundedYear: e.target.value }))}
                  className="block w-28 rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  placeholder="2024"
                />
              </label>
            </>
          ) : (
            <>
              {workspace.website && (
                <div className="flex items-center gap-2 text-sm text-[var(--ink-soft)]">
                  <Globe className="h-4 w-4 text-[var(--ink-muted)]" />
                  <a
                    href={workspace.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--accent)] hover:underline"
                  >
                    {workspace.website}
                  </a>
                </div>
              )}
              {workspace.foundedYear && (
                <div className="flex items-center gap-2 text-sm text-[var(--ink-soft)]">
                  <Calendar className="h-4 w-4 text-[var(--ink-muted)]" />
                  Founded {workspace.foundedYear}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Mission */}
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface-0)] p-6">
        <h3 className="text-sm font-semibold text-[var(--ink)]">Mission Statement</h3>
        {editing ? (
          <textarea
            value={form.mission}
            onChange={(e) => setForm((f) => ({ ...f, mission: e.target.value }))}
            rows={3}
            className="mt-3 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-1)] px-4 py-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            placeholder="What is your company's mission?"
          />
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-soft)]">
            {workspace.mission?.statement || (
              <span className="italic text-[var(--ink-muted)]">No mission statement defined</span>
            )}
          </p>
        )}
      </section>

      {/* Vision */}
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface-0)] p-6">
        <h3 className="text-sm font-semibold text-[var(--ink)]">Vision Statement</h3>
        {editing ? (
          <textarea
            value={form.vision}
            onChange={(e) => setForm((f) => ({ ...f, vision: e.target.value }))}
            rows={3}
            className="mt-3 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-1)] px-4 py-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            placeholder="Where is your company heading?"
          />
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-soft)]">
            {workspace.mission?.vision || (
              <span className="italic text-[var(--ink-muted)]">No vision statement defined</span>
            )}
          </p>
        )}
      </section>

      {/* Core Values */}
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface-0)] p-6">
        <h3 className="text-sm font-semibold text-[var(--ink)]">Core Values</h3>
        {editing ? (
          <div className="mt-3">
            <input
              type="text"
              value={form.values}
              onChange={(e) => setForm((f) => ({ ...f, values: e.target.value }))}
              className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface-1)] px-4 py-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
              placeholder="Comma-separated values (e.g., Innovation, Integrity, Excellence)"
            />
            <p className="mt-1 text-xs text-[var(--ink-muted)]">Separate values with commas</p>
          </div>
        ) : coreValues.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {coreValues.map((value, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--ink-soft)]"
              >
                <Tag className="h-3 w-3" />
                {value}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm italic text-[var(--ink-muted)]">No core values defined</p>
        )}
      </section>
    </div>
  )
}
