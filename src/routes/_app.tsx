import { useState, useEffect, useCallback } from 'react'
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Menu, Command } from 'lucide-react'
import { Sidebar } from '#/components/Sidebar'
import { CommandPalette } from '#/components/CommandPalette'
import { ErrorBoundary } from '#/components/shared/ErrorBoundary'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30 seconds
      refetchOnWindowFocus: false,
    },
  },
})

export const Route = createFileRoute('/_app')({
  // TODO: Add onboarding redirect once workspace server functions are ready
  // beforeLoad: async () => {
  //   const ws = await getWorkspace()
  //   if (!ws?.onboardingCompletedAt) {
  //     throw redirect({ to: '/onboarding' })
  //   }
  // },
  component: AppLayout,
})

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)

  // Global Cmd+K / Ctrl+K handler
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const closeMobile = useCallback(() => setMobileOpen(false), [])
  const closeCmdPalette = useCallback(() => setCmdOpen(false), [])

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex h-screen overflow-hidden">
        <Sidebar mobileOpen={mobileOpen} onMobileClose={closeMobile} />

        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Mobile header */}
          <header className="flex items-center gap-3 border-b border-[var(--line)] bg-[var(--surface-0)] px-4 py-3 md:hidden">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1 text-[var(--ink-soft)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-[var(--accent)] text-[0.6rem] font-extrabold text-white">
                G
              </div>
              <span className="text-sm font-bold text-[var(--ink)]">GDC</span>
            </div>
            <div className="flex-1" />
            <button
              onClick={() => setCmdOpen(true)}
              className="rounded-lg p-1 text-[var(--ink-soft)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)]"
              aria-label="Command palette"
            >
              <Command className="h-4 w-4" />
            </button>
          </header>

          <main className="flex-1 overflow-auto">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </main>
        </div>
      </div>

      <CommandPalette open={cmdOpen} onClose={closeCmdPalette} />
    </QueryClientProvider>
  )
}
