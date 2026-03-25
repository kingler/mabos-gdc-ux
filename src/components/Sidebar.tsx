import { useState, useEffect, useCallback } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import {
  MessageSquare,
  LayoutDashboard,
  Building2,
  Target,
  Map,
  ListChecks,
  Zap,
  ChevronsLeft,
  ChevronsRight,
  Sun,
  Moon,
  Monitor,
  X,
} from 'lucide-react'
import { cn } from '#/lib/utils'

const STORAGE_KEY = 'mabos-sidebar-collapsed'

const mainNavItems = [
  {
    label: 'Workspace',
    icon: Building2,
    to: '/workspace' as const,
  },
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
  onClick,
}: {
  item: (typeof mainNavItems)[number] | (typeof entityNavItems)[number]
  collapsed: boolean
  onClick?: () => void
}) {
  const Icon = item.icon
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: item.to === '/' }}
      className={cn(
        'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        'text-[var(--ink-soft)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)]',
        collapsed && 'justify-center px-2',
        'primary' in item && item.primary && 'text-[var(--accent)]',
      )}
      activeProps={{
        className: cn(
          'bg-[var(--sidebar-active)] text-[var(--ink)] hover:bg-[var(--sidebar-active)]',
          '[&]:text-[var(--ink)]',
        ),
      }}
      title={collapsed ? item.label : undefined}
      onClick={onClick}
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
    <div className="px-3 pb-1 pt-3 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[var(--ink-soft)] opacity-60">
      {children}
    </div>
  )
}

// ─── Theme Toggle ─────────────────────────────────────────────────────────

type ThemeMode = 'light' | 'dark' | 'auto'

function getThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'auto'
  const stored = localStorage.getItem('theme')
  if (stored === 'light' || stored === 'dark' || stored === 'auto') return stored
  return 'auto'
}

function applyTheme(mode: ThemeMode) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const resolved = mode === 'auto' ? (prefersDark ? 'dark' : 'light') : mode
  document.documentElement.classList.remove('light', 'dark')
  document.documentElement.classList.add(resolved)
  if (mode === 'auto') {
    document.documentElement.removeAttribute('data-theme')
  } else {
    document.documentElement.setAttribute('data-theme', mode)
  }
  document.documentElement.style.colorScheme = resolved
}

function ThemeButton({ collapsed }: { collapsed: boolean }) {
  const [mode, setMode] = useState<ThemeMode>('auto')

  useEffect(() => {
    const m = getThemeMode()
    setMode(m)
    applyTheme(m)
  }, [])

  useEffect(() => {
    if (mode !== 'auto') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('auto')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode])

  function toggle() {
    const next: ThemeMode = mode === 'light' ? 'dark' : mode === 'dark' ? 'auto' : 'light'
    setMode(next)
    applyTheme(next)
    localStorage.setItem('theme', next)
  }

  const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor
  const label =
    mode === 'auto'
      ? 'Theme: auto (system)'
      : `Theme: ${mode}`

  return (
    <button
      onClick={toggle}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        'text-[var(--ink-soft)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)]',
        collapsed && 'justify-center px-2',
      )}
      title={label}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span className="capitalize">{mode === 'auto' ? 'Auto' : mode}</span>}
    </button>
  )
}

// ─── Sidebar Content (shared between desktop & mobile drawer) ───────────

function SidebarContent({
  collapsed,
  onNavClick,
}: {
  collapsed: boolean
  onNavClick?: () => void
}) {
  return (
    <>
      {/* Branding */}
      <div className={cn('flex items-center gap-2 px-4 py-5', collapsed && 'justify-center px-2')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-extrabold text-white">
          M
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-sm font-bold text-[var(--ink)]">MABOS</div>
            <div className="truncate text-[0.65rem] text-[var(--ink-soft)]">
              Business Operating System
            </div>
          </div>
        )}
      </div>

      {/* Separator */}
      <div className="mx-3 h-px bg-[var(--line)]" />

      {/* Main nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pt-3">
        {mainNavItems.map((item) => (
          <NavItem key={item.to} item={item} collapsed={collapsed} onClick={onNavClick} />
        ))}

        <SectionLabel collapsed={collapsed}>Entities</SectionLabel>

        {entityNavItems.map((item) => (
          <NavItem key={item.to} item={item} collapsed={collapsed} onClick={onNavClick} />
        ))}
      </nav>
    </>
  )
}

// ─── Desktop Sidebar ────────────────────────────────────────────────────

export function Sidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen?: boolean
  onMobileClose?: () => void
}) {
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  })

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, String(collapsed))
  }, [collapsed])

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onMobileClose?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [mobileOpen, onMobileClose])

  // Auto-close mobile drawer on route change
  const router = useRouter()
  useEffect(() => {
    if (!mobileOpen) return
    const unsub = router.subscribe('onBeforeNavigate', () => {
      onMobileClose?.()
    })
    return unsub
  }, [mobileOpen, onMobileClose, router])

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <aside
        className={cn(
          'hidden md:flex h-screen flex-col border-r border-[var(--line)] bg-[var(--sidebar-bg)] transition-[width] duration-200',
          collapsed ? 'w-[60px]' : 'w-[240px]',
        )}
      >
        <SidebarContent collapsed={collapsed} />

        {/* Separator */}
        <div className="mx-3 h-px bg-[var(--line)]" />

        {/* Bottom controls */}
        <div className="space-y-0.5 p-2">
          <ThemeButton collapsed={collapsed} />
          <button
            onClick={() => setCollapsed((prev) => !prev)}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              'text-[var(--ink-soft)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)]',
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

      {/* ── Mobile drawer overlay ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={onMobileClose}
        />
      )}

      {/* ── Mobile drawer ── */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-[var(--line)] bg-[var(--sidebar-bg)] transition-transform duration-200 md:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Close button */}
        <div className="flex items-center justify-end px-2 pt-2">
          <button
            onClick={onMobileClose}
            className="rounded-lg p-2 text-[var(--ink-soft)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <SidebarContent collapsed={false} onNavClick={onMobileClose} />

        <div className="mx-3 h-px bg-[var(--line)]" />

        <div className="space-y-0.5 p-2">
          <ThemeButton collapsed={false} />
        </div>
      </aside>
    </>
  )
}
