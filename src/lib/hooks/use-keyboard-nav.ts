import { useEffect, useRef, useCallback } from 'react'

interface UseKeyboardNavOptions<T> {
  items: T[]
  selectedIndex: number
  onSelect: (index: number) => void
  onConfirm?: (item: T) => void
  onEscape?: () => void
  enabled?: boolean
}

/**
 * Keyboard navigation hook for entity list panels.
 *
 * Returns a `containerRef` that should be attached to the scrollable list container.
 * Keyboard events only fire when the container (or a descendant) has focus.
 * The selected item is automatically scrolled into view.
 */
export function useKeyboardNav<T>({
  items,
  selectedIndex,
  onSelect,
  onConfirm,
  onEscape,
  enabled = true,
}: UseKeyboardNavOptions<T>) {
  const containerRef = useRef<HTMLDivElement>(null)

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled || items.length === 0) return

      // Only handle when focus is inside the container (not in an input/textarea)
      const active = document.activeElement
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement
      ) {
        return
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          onSelect(Math.min(selectedIndex + 1, items.length - 1))
          break
        case 'ArrowUp':
          e.preventDefault()
          onSelect(Math.max(selectedIndex - 1, 0))
          break
        case 'Enter':
          if (items[selectedIndex] && onConfirm) {
            e.preventDefault()
            onConfirm(items[selectedIndex])
          }
          break
        case 'Escape':
          onEscape?.()
          break
      }
    },
    [items, selectedIndex, onSelect, onConfirm, onEscape, enabled],
  )

  useEffect(() => {
    if (!enabled) return

    const container = containerRef.current
    if (!container) return

    container.addEventListener('keydown', handleKeyDown)
    return () => container.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown, enabled])

  // Scroll selected item into view
  useEffect(() => {
    if (!enabled || selectedIndex < 0) return

    const container = containerRef.current
    if (!container) return

    const items = container.querySelectorAll('[data-kb-item]')
    const target = items[selectedIndex]
    if (target) {
      target.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [selectedIndex, enabled])

  return { containerRef }
}
