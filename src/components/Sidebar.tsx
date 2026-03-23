import { useState, useEffect } from 'react'
import { Link } from '@tanstack/react-router'
import {
  MessageSquare,
  LayoutDashboard,
  Target,
  Map,
  ListChecks,
  Zap,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { cn } from '#/lib/utils'

const STORAGE_KEY = 'gdc-sidebar-collapsed'

const mainNavItems = [
  {
    label: 'Chat',
    icon: MessageSquare,
    to: '/chat' as const,
    primary: true,
  },
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    to: '/' as const,
  },
]

const entityNavItems = [
  { label: 'Goals', icon: Target, to: '/goals' as const },
  { label: 'Plans', icon: Map, to: '/plans' as const },
  { label: 'Tasks', icon: ListChecks, to: '/tasks' as const },
  { label: 'Actions', icon: Zap, to: '/actions' as const },
]

function NavItem({
  item,
  collapsed,
}: {
  item: (typeof mainNavItems)[number] | (typeof entityNavItems)[number]
  collapsed: boolean
}) {
  const Icon = item.icon
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === '/' }}
      className={cn(
        'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        'text-[var(--sea-ink-soft)] hover:bg-[var(--link-bg-hover)] hover:text-[var(--sea-ink)]',
        collapsed && 'justify-center px-2',
        'primary' in item && item.primary && 'text-[var(--lagoon-deep)]',
      )}
      activeProps={{
        className: cn(
          'bg-[rgba(79,184,178,0.12)] text-[var(--lagoon-deep)] hover:bg-[rgba(79,184,178,0.18)]',
          '[&]:text-[var(--lagoon-deep)]',
        ),
      }}
      title={collapsed ? item.label : undefined}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  )
}

function SectionLabel({ collapsed, children }: { collapsed: boolean; children: React.ReactNode }) {
  if (collapsed) {
    return <div className="mx-auto my-1 h-px w-6 bg-[var(--line)]" />
  }
  return (
    <div className="px-3 pb-1 pt-3 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[var(--sea-ink-soft)] opacity-60">
      {children}
    </div>
  )
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  })

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, String(collapsed))
  }, [collapsed])

  return (
    <aside
      className={cn(
        'flex h-screen flex-col border-r border-[var(--line)] bg-[var(--surface-strong)] transition-[width] duration-200',
        collapsed ? 'w-[60px]' : 'w-[240px]',
      )}
    >
      {/* Branding */}
      <div className={cn('flex items-center gap-2 px-4 py-5', collapsed && 'justify-center px-2')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--lagoon)] text-sm font-extrabold text-white">
          G
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-sm font-bold text-[var(--sea-ink)]">GDC</div>
            <div className="truncate text-[0.65rem] text-[var(--sea-ink-soft)]">
              Goal Decomposition
            </div>
          </div>
        )}
      </div>

      {/* Separator */}
      <div className="mx-3 h-px bg-[var(--line)]" />

      {/* Main nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pt-3">
        {mainNavItems.map((item) => (
          <NavItem key={item.to} item={item} collapsed={collapsed} />
        ))}

        <SectionLabel collapsed={collapsed}>Entities</SectionLabel>

        {entityNavItems.map((item) => (
          <NavItem key={item.to} item={item} collapsed={collapsed} />
        ))}
      </nav>

      {/* Separator */}
      <div className="mx-3 h-px bg-[var(--line)]" />

      {/* Collapse toggle */}
      <div className="p-2">
        <button
          onClick={() => setCollapsed((prev) => !prev)}
          className={cn(
            'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            'text-[var(--sea-ink-soft)] hover:bg-[var(--link-bg-hover)] hover:text-[var(--sea-ink)]',
            collapsed && 'justify-center px-2',
          )}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronsRight className="h-5 w-5 shrink-0" />
          ) : (
            <>
              <ChevronsLeft className="h-5 w-5 shrink-0" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
