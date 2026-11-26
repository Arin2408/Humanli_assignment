import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PageMeta } from '../lib/types'

interface Props {
  meta: PageMeta
  onPage: (page: number) => void
  /** Smaller layout for narrow cards such as the activity sidebar. */
  compact?: boolean
}

/** Footer shown at the bottom of every card that lists items. */
export function Pagination({ meta, onPage, compact = false }: Props) {
  if (meta.total === 0) return null
  const first = (meta.page - 1) * meta.limit + 1
  const last = Math.min(meta.page * meta.limit, meta.total)
  const pages = Math.max(meta.totalPages, 1)
  const button = 'flex size-8 items-center justify-center rounded-md border border-control bg-white text-ink hover:bg-canvas'

  return (
    <nav aria-label="Pages" className={`flex items-center justify-between gap-3 border-t border-line bg-canvas/60 text-xs text-muted ${compact ? 'px-4 py-2.5' : 'px-5 py-3'}`}>
      <span aria-live="polite">
        {first}–{last} of {meta.total}
      </span>
      <span className="flex items-center gap-2">
        {!compact && <span>Page {meta.page} of {pages}</span>}
        <button className={button} aria-label="Previous page" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
          <ChevronLeft size={16} aria-hidden />
        </button>
        <button className={button} aria-label="Next page" disabled={meta.page >= pages} onClick={() => onPage(meta.page + 1)}>
          <ChevronRight size={16} aria-hidden />
        </button>
      </span>
    </nav>
  )
}
