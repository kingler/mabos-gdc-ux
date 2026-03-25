import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Building2, LayoutGrid, FileText } from 'lucide-react'
import { cn } from '#/lib/utils'
import { useWorkspace } from '#/lib/hooks/use-workspace'
import { CompanyProfile } from '#/components/workspace/CompanyProfile'
import { BmcCanvas } from '#/components/workspace/BmcCanvas'
import { DocumentViewer } from '#/components/workspace/DocumentViewer'

export const Route = createFileRoute('/_app/workspace')({
  component: WorkspacePage,
})

type Tab = 'profile' | 'bmc' | 'documents'

const TABS: { id: Tab; label: string; icon: typeof Building2 }[] = [
  { id: 'profile', label: 'Company Profile', icon: Building2 },
  { id: 'bmc', label: 'Business Model Canvas', icon: LayoutGrid },
  { id: 'documents', label: 'Documents', icon: FileText },
]

function WorkspacePage() {
  const [activeTab, setActiveTab] = useState<Tab>('profile')
  const { data: workspace } = useWorkspace()

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[var(--ink)]">Workspace</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Manage your company profile, business model, and documents.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-8 border-b border-[var(--line)]">
        <nav className="-mb-px flex gap-6" aria-label="Workspace tabs">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-[var(--accent)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink-soft)]',
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab content */}
      {activeTab === 'profile' && <CompanyProfile />}
      {activeTab === 'bmc' && workspace && <BmcCanvas workspaceId={workspace.id} />}
      {activeTab === 'bmc' && !workspace && (
        <div className="py-20 text-center text-sm text-[var(--ink-muted)]">
          No workspace found. Complete onboarding first.
        </div>
      )}
      {activeTab === 'documents' && workspace && (
        <DocumentViewer workspaceId={workspace.id} />
      )}
      {activeTab === 'documents' && !workspace && (
        <div className="py-20 text-center text-sm text-[var(--ink-muted)]">
          No workspace found. Complete onboarding first.
        </div>
      )}
    </div>
  )
}
