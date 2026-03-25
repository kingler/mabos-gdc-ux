import { useState } from 'react'
import {
  FileText,
  Download,
  Loader2,
  ChevronLeft,
  LayoutGrid,
  Clock,
  Tag,
} from 'lucide-react'
import { cn } from '#/lib/utils'
import {
  useDocuments,
  useGenerateBusinessPlan,
  useGenerateBmcCanvas,
} from '#/lib/hooks/use-workspace'

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
  review: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
  final: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
}

const DOC_TYPE_LABELS: Record<string, string> = {
  business_plan: 'Business Plan',
  bmc_canvas: 'BMC Canvas',
  executive_summary: 'Executive Summary',
  pitch_deck_outline: 'Pitch Deck Outline',
}

// ─── Simple Markdown Renderer ───────────────────────────────────────────────

function MarkdownContent({ content }: { content: string }) {
  // Convert markdown to simple HTML
  const html = content
    // Headers
    .replace(/^### (.+)$/gm, '<h3 class="mt-6 mb-2 text-base font-semibold text-[var(--ink)]">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="mt-8 mb-3 text-lg font-bold text-[var(--ink)]">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="mt-6 mb-4 text-2xl font-bold text-[var(--ink)]">$1</h1>')
    // Bold
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-[var(--ink)]">$1</strong>')
    // Italic
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Horizontal rules
    .replace(/^---$/gm, '<hr class="my-6 border-[var(--line)]" />')
    // List items
    .replace(/^- (.+)$/gm, '<li class="ml-4 text-sm text-[var(--ink-soft)]">$1</li>')
    .replace(/^• (.+)$/gm, '<li class="ml-4 text-sm text-[var(--ink-soft)]">$1</li>')
    // Paragraphs (wrap remaining text lines)
    .replace(/^(?!<[hl]|<li|<hr|<strong|<em)(.+)$/gm, '<p class="text-sm leading-relaxed text-[var(--ink-soft)]">$1</p>')

  return (
    <div
      className="prose max-w-none"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

// ─── Document List ──────────────────────────────────────────────────────────

export function DocumentViewer({ workspaceId }: { workspaceId: string }) {
  const { data: documents, isLoading } = useDocuments(workspaceId)
  const generateBP = useGenerateBusinessPlan()
  const generateBMC = useGenerateBmcCanvas()
  const [viewingDoc, setViewingDoc] = useState<string | null>(null)

  const selectedDoc = viewingDoc
    ? documents?.find((d) => d.id === viewingDoc)
    : null

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-xl bg-[var(--surface-2)]" />
        ))}
      </div>
    )
  }

  // ─── Document detail view ─────────────────────────────────────────────────

  if (selectedDoc) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setViewingDoc(null)}
          className="flex items-center gap-1 text-sm font-medium text-[var(--ink-soft)] hover:text-[var(--ink)]"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to documents
        </button>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-0)]">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-[var(--line)] px-6 py-4">
            <div>
              <h3 className="text-lg font-bold text-[var(--ink)]">{selectedDoc.title}</h3>
              <div className="mt-1 flex items-center gap-3">
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[0.65rem] font-medium capitalize',
                    STATUS_STYLES[selectedDoc.status] || 'bg-[var(--surface-2)] text-[var(--ink-muted)]',
                  )}
                >
                  {selectedDoc.status}
                </span>
                <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                  <Tag className="h-3 w-3" />
                  v{selectedDoc.version}
                </span>
                <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                  <Clock className="h-3 w-3" />
                  {new Date(selectedDoc.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                // Placeholder for PDF export
                window.print()
              }}
              className="flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-6 print:px-0">
            {selectedDoc.contentMarkdown ? (
              <MarkdownContent content={selectedDoc.contentMarkdown} />
            ) : (
              <p className="text-sm italic text-[var(--ink-muted)]">No content available</p>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ─── Document list view ───────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Generate actions */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => generateBP.mutate(workspaceId)}
          disabled={generateBP.isPending}
          className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {generateBP.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileText className="h-4 w-4" />
          )}
          Generate Business Plan
        </button>
        <button
          onClick={() => generateBMC.mutate(workspaceId)}
          disabled={generateBMC.isPending}
          className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-0)] px-4 py-2.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-2)] disabled:opacity-60"
        >
          {generateBMC.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LayoutGrid className="h-4 w-4" />
          )}
          Generate BMC Document
        </button>
      </div>

      {/* Documents list */}
      {!documents || documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] py-16 text-center">
          <FileText className="h-10 w-10 text-[var(--ink-muted)]" />
          <p className="mt-3 text-sm font-medium text-[var(--ink-soft)]">No documents yet</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Generate a Business Plan or BMC Canvas to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => setViewingDoc(doc.id)}
              className="flex w-full items-center gap-4 rounded-xl border border-[var(--line)] bg-[var(--surface-0)] px-5 py-4 text-left transition-all hover:border-[var(--line-strong)] hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)]">
                <FileText className="h-5 w-5 text-[var(--ink-soft)]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--ink)]">{doc.title}</p>
                <div className="mt-1 flex items-center gap-3">
                  <span className="text-xs text-[var(--ink-muted)]">
                    {DOC_TYPE_LABELS[doc.docType] || doc.docType}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    v{doc.version}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-medium capitalize',
                  STATUS_STYLES[doc.status] || 'bg-[var(--surface-2)] text-[var(--ink-muted)]',
                )}
              >
                {doc.status}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
