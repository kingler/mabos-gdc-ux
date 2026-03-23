import { useMemo } from 'react'
import { ArrowRight } from 'lucide-react'
import { cn } from '#/lib/utils'

interface DAGNode {
  id: string
  label: string
  isCriticalPath?: boolean
}

interface DAGEdge {
  from: string
  to: string
}

interface DAGFragmentProps {
  nodes: DAGNode[]
  edges: DAGEdge[]
  onOpenFullDAG?: () => void
}

/**
 * Arrange nodes into layers via a simple topological approach:
 * nodes with no incoming edges go into layer 0, their successors into layer 1, etc.
 */
function layerize(nodes: DAGNode[], edges: DAGEdge[]): DAGNode[][] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const inDegree = new Map<string, number>()
  const successors = new Map<string, string[]>()

  for (const n of nodes) {
    inDegree.set(n.id, 0)
    successors.set(n.id, [])
  }
  for (const e of edges) {
    inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1)
    successors.get(e.from)?.push(e.to)
  }

  const layers: DAGNode[][] = []
  const visited = new Set<string>()
  let current = nodes.filter((n) => (inDegree.get(n.id) ?? 0) === 0)

  while (current.length > 0) {
    layers.push(current)
    for (const n of current) visited.add(n.id)
    const next = new Set<string>()
    for (const n of current) {
      for (const s of successors.get(n.id) ?? []) {
        if (!visited.has(s)) next.add(s)
      }
    }
    current = [...next]
      .map((id) => nodeMap.get(id))
      .filter((n): n is DAGNode => n !== undefined)
  }

  // Any remaining unvisited nodes (cycles or isolated) go into a final layer
  const remaining = nodes.filter((n) => !visited.has(n.id))
  if (remaining.length > 0) layers.push(remaining)

  return layers
}

export function DAGFragment({ nodes, edges, onOpenFullDAG }: DAGFragmentProps) {
  const layers = useMemo(() => layerize(nodes, edges), [nodes, edges])

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] overflow-hidden">
      <div className="px-4 py-3 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {layers.map((layer, li) => (
            <div key={li} className="flex items-center gap-2">
              {/* Layer column */}
              <div className="flex flex-col gap-1.5">
                {layer.map((node) => (
                  <div
                    key={node.id}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap border',
                      node.isCriticalPath
                        ? 'border-[var(--lagoon)] bg-[rgba(79,184,178,0.12)] text-[var(--lagoon-deep)]'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--sea-ink)]',
                    )}
                  >
                    {node.label}
                  </div>
                ))}
              </div>

              {/* Arrow between layers */}
              {li < layers.length - 1 && (
                <ArrowRight className="h-4 w-4 text-[var(--sea-ink-soft)] shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Open full DAG link */}
      {onOpenFullDAG && (
        <div className="px-4 py-2 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={onOpenFullDAG}
            className="text-xs font-medium text-[var(--lagoon)] hover:text-[var(--lagoon-deep)] transition-colors cursor-pointer"
          >
            Open full DAG &rarr;
          </button>
        </div>
      )}
    </div>
  )
}
