import { cn } from '#/lib/utils'

// ─── Skeleton primitives ─────────────────────────────────────────────────────

function SkeletonBar({
  className,
  width = '100%',
}: {
  className?: string
  width?: string
}) {
  return (
    <div
      className={cn('h-3 animate-pulse rounded bg-[var(--surface-3)]', className)}
      style={{ width }}
    />
  )
}

// ─── SkeletonText ────────────────────────────────────────────────────────────

const LINE_WIDTHS = ['90%', '80%', '60%', '75%', '85%', '70%', '95%', '65%']

export function SkeletonText({ lines = 3 }: { lines: number }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBar
          key={i}
          width={LINE_WIDTHS[i % LINE_WIDTHS.length]}
        />
      ))}
    </div>
  )
}

// ─── SkeletonCard ────────────────────────────────────────────────────────────

export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-4 space-y-3">
      {/* Header row */}
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-lg bg-[var(--surface-3)]" />
        <div className="flex-1 space-y-1.5">
          <SkeletonBar width="60%" className="h-3.5" />
          <SkeletonBar width="40%" className="h-2.5" />
        </div>
      </div>
      {/* Body lines */}
      <SkeletonBar width="90%" />
      <SkeletonBar width="75%" />
    </div>
  )
}

// ─── SkeletonList ────────────────────────────────────────────────────────────

export function SkeletonList({ count = 5 }: { count: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-lg border border-[var(--line)] bg-[var(--surface-1)] p-3 space-y-2"
        >
          <SkeletonBar width={LINE_WIDTHS[i % LINE_WIDTHS.length]} className="h-3.5" />
          <SkeletonBar width={LINE_WIDTHS[(i + 3) % LINE_WIDTHS.length]} className="h-2.5" />
        </div>
      ))}
    </div>
  )
}

// ─── SkeletonStatCard ────────────────────────────────────────────────────────

export function SkeletonStatCard() {
  return (
    <div className="animate-pulse rounded-xl border border-[var(--line)] bg-[var(--surface-1)] p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-[var(--surface-3)]" />
        <SkeletonBar width="50%" className="h-3" />
      </div>
      <SkeletonBar width="30%" className="h-7" />
    </div>
  )
}
