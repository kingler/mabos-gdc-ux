import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  LayoutDashboard,
  MessageSquare,
  Target,
  Map as MapIcon,
  ListChecks,
  Zap,
  Plus,
  Database,
  Sun,
  Moon,
  Monitor,
  Command,
} from 'lucide-react'
import { cn } from '#/lib/utils'
import { getGoals } from '#/server/functions/goals'
import { getPlans } from '#/server/functions/plans'
import { getTasks } from '#/server/functions/tasks'
import { getActions } from '#/server/functions/actions'
import { runSeed } from '#/server/functions/seed'

// ─── Types ──────────────────────────────────────────────────────────────────

interface CommandItem {
  id: string
  label: string
  description?: string
  icon?: React.ComponentType<{ className?: string }>
  action: () => void
  category: string
}

// ─── Theme helper ───────────────────────────────────────────────────────────

function toggleTheme() {
  const stored = localStorage.getItem('theme') || 'auto'
  const next = stored === 'light' ? 'dark' : stored === 'dark' ? 'auto' : 'light'
  localStorage.setItem('theme', next)

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const resolved = next === 'auto' ? (prefersDark ? 'dark' : 'light') : next

  document.documentElement.classList.remove('light', 'dark')
  document.documentElement.classList.add(resolved)
  if (next === 'auto') {
    document.documentElement.removeAttribute('data-theme')
  } else {
    document.documentElement.setAttribute('data-theme', next)
  }
  document.documentElement.style.colorScheme = resolved
}

// ─── Component ──────────────────────────────────────────────────────────────

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [search, setSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  // Fetch entities when palette opens
  const { data: goalsData = [] } = useQuery({
    queryKey: ['cmd-goals'],
    queryFn: () => getGoals(),
    enabled: open,
    staleTime: 1000 * 60,
  })

  const { data: plansData = [] } = useQuery({
    queryKey: ['cmd-plans'],
    queryFn: () => getPlans(),
    enabled: open,
    staleTime: 1000 * 60,
  })

  const { data: tasksData = [] } = useQuery({
    queryKey: ['cmd-tasks'],
    queryFn: () => getTasks(),
    enabled: open,
    staleTime: 1000 * 60,
  })

  const { data: actionsData = [] } = useQuery({
    queryKey: ['cmd-actions'],
    queryFn: () => getActions(),
    enabled: open,
    staleTime: 1000 * 60,
  })

  // Build static commands
  const staticCommands = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      {
        id: 'nav-dashboard',
        label: 'Go to Dashboard',
        icon: LayoutDashboard,
        action: () => navigate({ to: '/' }),
        category: 'Navigation',
      },
      {
        id: 'nav-chat',
        label: 'Go to Chat',
        icon: MessageSquare,
        action: () => navigate({ to: '/chat' }),
        category: 'Navigation',
      },
      {
        id: 'nav-goals',
        label: 'Go to Goals',
        icon: Target,
        action: () => navigate({ to: '/goals' }),
        category: 'Navigation',
      },
      {
        id: 'nav-plans',
        label: 'Go to Plans',
        icon: MapIcon,
        action: () => navigate({ to: '/plans' }),
        category: 'Navigation',
      },
      {
        id: 'nav-tasks',
        label: 'Go to Tasks',
        icon: ListChecks,
        action: () => navigate({ to: '/tasks' }),
        category: 'Navigation',
      },
      {
        id: 'nav-actions',
        label: 'Go to Actions',
        icon: Zap,
        action: () => navigate({ to: '/actions' }),
        category: 'Navigation',
      },
    ]

    const acts: CommandItem[] = [
      {
        id: 'act-new-goal',
        label: 'New Goal',
        icon: Plus,
        action: () => navigate({ to: '/goals' }),
        category: 'Actions',
      },
      {
        id: 'act-new-chat',
        label: 'New Chat Thread',
        icon: Plus,
        action: () => navigate({ to: '/chat' }),
        category: 'Actions',
      },
      {
        id: 'act-seed',
        label: 'Seed Database',
        icon: Database,
        action: () => {
          runSeed()
        },
        category: 'Actions',
      },
      {
        id: 'act-theme',
        label: 'Toggle Theme',
        description: 'Switch between light / dark / auto',
        icon: Sun,
        action: toggleTheme,
        category: 'Actions',
      },
    ]

    return [...nav, ...acts]
  }, [navigate])

  // Build entity commands
  const entityCommands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = []

    for (const g of goalsData) {
      items.push({
        id: `goal-${g.id}`,
        label: `${g.code} — ${g.statement}`,
        icon: Target,
        action: () => navigate({ to: '/goals' }),
        category: 'Entities',
      })
    }

    for (const p of plansData) {
      items.push({
        id: `plan-${p.id}`,
        label: `${p.code} — ${p.name}`,
        icon: MapIcon,
        action: () => navigate({ to: '/plans' }),
        category: 'Entities',
      })
    }

    for (const t of tasksData) {
      items.push({
        id: `task-${t.id}`,
        label: `${t.code} — ${t.name}`,
        icon: ListChecks,
        action: () => navigate({ to: '/tasks' }),
        category: 'Entities',
      })
    }

    for (const a of actionsData) {
      items.push({
        id: `action-${a.id}`,
        label: `${a.code} — ${a.name}`,
        icon: Zap,
        action: () => navigate({ to: '/actions' }),
        category: 'Entities',
      })
    }

    return items
  }, [goalsData, plansData, tasksData, actionsData, navigate])

  // Filter commands by search
  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim()
    const all = [...staticCommands, ...entityCommands]
    if (!term) {
      // Show only static commands when no search
      return staticCommands
    }
    return all.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(term) ||
        (cmd.description && cmd.description.toLowerCase().includes(term)),
    )
  }, [search, staticCommands, entityCommands])

  // Group by category
  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>()
    for (const item of filtered) {
      if (!map.has(item.category)) map.set(item.category, [])
      map.get(item.category)!.push(item)
    }
    return map
  }, [filtered])

  // Flat list for keyboard nav
  const flatList = useMemo(() => {
    const items: CommandItem[] = []
    for (const [, group] of grouped) {
      items.push(...group)
    }
    return items
  }, [grouped])

  // Reset on open/close
  useEffect(() => {
    if (open) {
      setSearch('')
      setSelectedIndex(0)
      // Focus with slight delay for animation
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  // Reset index when filter changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [search])

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current) return
    const selected = listRef.current.querySelector('[data-selected="true"]')
    if (selected) {
      selected.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex])

  const runCommand = useCallback(
    (item: CommandItem) => {
      onClose()
      // Delay action slightly so modal closes first
      requestAnimationFrame(() => item.action())
    },
    [onClose],
  )

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex((prev) => (prev + 1) % Math.max(flatList.length, 1))
          break
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex((prev) =>
            prev <= 0 ? Math.max(flatList.length - 1, 0) : prev - 1,
          )
          break
        case 'Enter':
          e.preventDefault()
          if (flatList[selectedIndex]) {
            runCommand(flatList[selectedIndex])
          }
          break
        case 'Escape':
          e.preventDefault()
          onClose()
          break
      }
    },
    [flatList, selectedIndex, runCommand, onClose],
  )

  if (!open) return null

  let itemIndex = -1

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-[fadeIn_150ms_ease]"
      onClick={onClose}
    >
      <div
        className="mx-auto mt-[15vh] max-w-xl rounded-xl border border-[var(--line)] bg-[var(--surface-0)] shadow-2xl animate-[slideDown_150ms_ease]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-[var(--line)] px-4">
          <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Type a command or search..."
            className="w-full bg-transparent py-3 text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none text-sm"
          />
          <kbd className="hidden sm:inline-flex shrink-0 items-center gap-0.5 rounded border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.65rem] text-[var(--ink-muted)]">
            esc
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[60vh] overflow-y-auto py-2">
          {flatList.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
              No results found
            </div>
          ) : (
            Array.from(grouped.entries()).map(([category, items]) => (
              <div key={category}>
                <div className="px-4 py-1.5 text-xs font-medium text-[var(--ink-muted)] uppercase tracking-wider">
                  {category}
                </div>
                {items.map((item) => {
                  itemIndex++
                  const isSelected = itemIndex === selectedIndex
                  const currentIdx = itemIndex
                  const Icon = item.icon
                  return (
                    <div
                      key={item.id}
                      data-selected={isSelected}
                      className={cn(
                        'flex items-center gap-3 px-4 py-2.5 cursor-pointer text-sm transition-colors',
                        isSelected
                          ? 'bg-[var(--surface-2)] text-[var(--ink)]'
                          : 'text-[var(--ink-soft)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]',
                      )}
                      onClick={() => runCommand(item)}
                      onMouseEnter={() => setSelectedIndex(currentIdx)}
                    >
                      {Icon && <Icon className="h-4 w-4 shrink-0" />}
                      <div className="min-w-0 flex-1">
                        <div className="truncate">{item.label}</div>
                        {item.description && (
                          <div className="truncate text-xs text-[var(--ink-muted)]">
                            {item.description}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer hint */}
        <div className="flex items-center gap-4 border-t border-[var(--line)] px-4 py-2 text-[0.65rem] text-[var(--ink-muted)]">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-[var(--line)] bg-[var(--surface-2)] px-1 py-0.5">
              &uarr;&darr;
            </kbd>
            navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-[var(--line)] bg-[var(--surface-2)] px-1 py-0.5">
              &crarr;
            </kbd>
            select
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-[var(--line)] bg-[var(--surface-2)] px-1 py-0.5">
              esc
            </kbd>
            close
          </span>
        </div>
      </div>
    </div>
  )
}
