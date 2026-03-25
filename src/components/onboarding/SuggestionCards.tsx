import { useState } from 'react'
import { cn } from '#/lib/utils'

// ─── Types ────────────────────────────────────────────────────────────────────

interface TextSuggestion {
  text: string
}

interface ValueSuggestion {
  value: string
  reason: string
}

interface BmcSuggestion {
  title: string
  description: string
}

interface SuggestionCardsProps {
  type: 'vision' | 'mission' | 'values' | 'bmc_block'
  suggestions: TextSuggestion[] | ValueSuggestion[] | BmcSuggestion[]
  isLoading: boolean
  error?: string
  onSelectText?: (text: string) => void
  onSelectValues?: (values: string[]) => void
  onSelectBmcItems?: (items: Array<{ title: string; description: string }>) => void
  onDismiss?: () => void
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="border border-[var(--line)] rounded-lg p-3 space-y-2 animate-pulse">
      <div className="h-3.5 bg-[var(--surface-2)] rounded w-3/4" />
      <div className="h-3 bg-[var(--surface-2)] rounded w-full" />
      <div className="h-3 bg-[var(--surface-2)] rounded w-2/3" />
    </div>
  )
}

// ─── Text suggestion card (vision/mission) ────────────────────────────────────

function TextSuggestionCard({
  suggestion,
  onSelect,
}: {
  suggestion: TextSuggestion
  onSelect: (text: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(suggestion.text)}
      className="w-full text-left border border-[var(--line)] rounded-lg p-3 hover:border-[var(--line-strong)] hover:bg-[var(--surface-1)] transition-all group"
    >
      <p className="text-sm text-[var(--ink)] leading-relaxed">{suggestion.text}</p>
      <span className="text-xs text-[var(--ink-soft)] group-hover:text-[var(--ink)] mt-2 inline-block transition-colors">
        Use this &rarr;
      </span>
    </button>
  )
}

// ─── Value suggestion pills ───────────────────────────────────────────────────

function ValueSuggestionList({
  suggestions,
  onSelect,
}: {
  suggestions: ValueSuggestion[]
  onSelect: (values: string[]) => void
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set())

  function toggleValue(value: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(value)) {
        next.delete(value)
      } else {
        next.add(value)
      }
      return next
    })
  }

  return (
    <div>
      <div className="space-y-1.5">
        {suggestions.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => toggleValue(s.value)}
            className={cn(
              'w-full text-left border rounded-lg p-2.5 transition-all flex items-start gap-2.5',
              selected.has(s.value)
                ? 'border-[var(--ink)] bg-[var(--surface-1)]'
                : 'border-[var(--line)] hover:border-[var(--line-strong)]',
            )}
          >
            <span
              className={cn(
                'mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 text-[10px] transition-colors',
                selected.has(s.value)
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface-0)]'
                  : 'border-[var(--line-strong)]',
              )}
            >
              {selected.has(s.value) ? '\u2713' : ''}
            </span>
            <div className="min-w-0">
              <span className="text-sm font-medium text-[var(--ink)]">{s.value}</span>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">{s.reason}</p>
            </div>
          </button>
        ))}
      </div>
      {selected.size > 0 && (
        <button
          type="button"
          onClick={() => onSelect(Array.from(selected))}
          className="mt-3 bg-[var(--ink)] text-[var(--surface-0)] rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Add {selected.size} value{selected.size > 1 ? 's' : ''} &rarr;
        </button>
      )}
    </div>
  )
}

// ─── BMC item cards ───────────────────────────────────────────────────────────

function BmcSuggestionList({
  suggestions,
  onSelect,
}: {
  suggestions: BmcSuggestion[]
  onSelect: (items: Array<{ title: string; description: string }>) => void
}) {
  const [selected, setSelected] = useState<Set<number>>(new Set())

  function toggleItem(idx: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) {
        next.delete(idx)
      } else {
        next.add(idx)
      }
      return next
    })
  }

  return (
    <div>
      <div className="space-y-1.5">
        {suggestions.map((s, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => toggleItem(idx)}
            className={cn(
              'w-full text-left border rounded-lg p-3 transition-all flex items-start gap-2.5',
              selected.has(idx)
                ? 'border-[var(--ink)] bg-[var(--surface-1)]'
                : 'border-[var(--line)] hover:border-[var(--line-strong)]',
            )}
          >
            <span
              className={cn(
                'mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 text-[10px] transition-colors',
                selected.has(idx)
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface-0)]'
                  : 'border-[var(--line-strong)]',
              )}
            >
              {selected.has(idx) ? '\u2713' : ''}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-medium text-[var(--ink)]">{s.title}</div>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5 line-clamp-2">
                {s.description}
              </p>
            </div>
          </button>
        ))}
      </div>
      {selected.size > 0 && (
        <button
          type="button"
          onClick={() => {
            const items = Array.from(selected).map((idx) => suggestions[idx])
            onSelect(items)
          }}
          className="mt-3 bg-[var(--ink)] text-[var(--surface-0)] rounded-lg px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Add {selected.size} item{selected.size > 1 ? 's' : ''} &rarr;
        </button>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SuggestionCards({
  type,
  suggestions,
  isLoading,
  error,
  onSelectText,
  onSelectValues,
  onSelectBmcItems,
  onDismiss,
}: SuggestionCardsProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="border border-[var(--line)] rounded-xl p-4 bg-[var(--surface-0)] max-w-md space-y-3">
        <div className="flex items-center gap-2 text-xs text-[var(--ink-soft)]">
          <span className="inline-block w-3 h-3 border-2 border-[var(--ink-soft)] border-t-transparent rounded-full animate-spin" />
          Generating suggestions...
        </div>
        <SkeletonCard />
        <SkeletonCard />
        {type === 'values' && <SkeletonCard />}
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="border border-[var(--line)] rounded-xl p-4 bg-[var(--surface-2)] max-w-md">
        <p className="text-sm text-[var(--ink-soft)]">
          Sorry, I couldn&apos;t generate suggestions right now. Please try again or fill in the
          field manually.
        </p>
        <p className="text-xs text-[var(--ink-soft)] mt-1">{error}</p>
      </div>
    )
  }

  // No suggestions
  if (!suggestions || suggestions.length === 0) {
    return null
  }

  return (
    <div className="border border-[var(--line)] rounded-xl p-4 bg-[var(--surface-0)] max-w-md">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-[var(--ink-soft)] uppercase tracking-wider">
          Neo&apos;s Suggestions
        </span>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
          >
            Dismiss
          </button>
        )}
      </div>

      <div className="space-y-2">
        {(type === 'vision' || type === 'mission') &&
          onSelectText &&
          (suggestions as TextSuggestion[]).map((s, idx) => (
            <TextSuggestionCard key={idx} suggestion={s} onSelect={onSelectText} />
          ))}

        {type === 'values' && onSelectValues && (
          <ValueSuggestionList
            suggestions={suggestions as ValueSuggestion[]}
            onSelect={onSelectValues}
          />
        )}

        {type === 'bmc_block' && onSelectBmcItems && (
          <BmcSuggestionList
            suggestions={suggestions as BmcSuggestion[]}
            onSelect={onSelectBmcItems}
          />
        )}
      </div>
    </div>
  )
}
