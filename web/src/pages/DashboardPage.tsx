import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, ErrorNote, Loading, PageHeader, StatusBadge, StatusDot, Time } from '../components/ui'
import { Pagination } from '../components/Pagination'
import { get } from '../lib/api'
import { useAuth } from '../lib/auth'
import { label, plural } from '../lib/format'
import { STATUSES, type Stats, type Ticket } from '../lib/types'

function Breakdown({ title, param, counts, total }: { title: string; param: string; counts: Record<string, number>; total: number }) {
  return (
    <section className="panel">
      <h2 className="panel-title">{title}</h2>
      <ul className="space-y-1 p-3">
        {Object.entries(counts).map(([key, count]) => (
          <li key={key}>
            <Link to={`/tickets?${param}=${key}`} className="block rounded-lg px-2 py-2 text-sm hover:bg-canvas">
              <span className="flex justify-between"><span>{label(key)}</span><span className="font-medium tabular-nums">{count}</span></span>
              <span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-line">
                <span className="block h-1.5 rounded-full bg-brand" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => get<Stats>('/stats').then((r) => r.data) })
  const [page, setPage] = useState(1)
  const recent = useQuery({
    queryKey: ['tickets', 'recent', page],
    queryFn: () => get<Ticket[]>(`/tickets?sort=-updatedAt&limit=5&page=${page}`),
    placeholderData: keepPreviousData,
  })
  const error = stats.error ?? recent.error
  if (error) return <ErrorNote error={error} />
  if (!stats.data || !recent.data) return <Loading rows={8} />
  const { total, byStatus, byPriority, byCategory } = stats.data

  return (
    <>
      <PageHeader title="Dashboard" text={isAdmin ? `${plural(total, 'ticket')} across all users` : `You have raised ${plural(total, 'ticket')}`} />

      <div className="panel mb-6 grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        {STATUSES.map((status) => (
          <Link key={status} to={`/tickets?status=${status}`} className="-mt-px -ml-px border-t border-l border-line p-5 hover:bg-canvas">
            <span className="flex items-center gap-2 text-sm text-muted"><StatusDot status={status} />{label(status)}</span>
            <span className="mt-2 block text-3xl font-semibold tracking-tight tabular-nums">{byStatus[status]}</span>
          </Link>
        ))}
      </div>

      {total === 0 ? (
        <Empty
          title="No tickets yet"
          text={isAdmin ? 'New tickets will appear here as users submit them.' : 'Submit a ticket when you need help.'}
          action={!isAdmin && <Link to="/tickets/new" className="btn-primary">New ticket</Link>}
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <section className="panel overflow-hidden" aria-busy={recent.isPlaceholderData}>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5 text-sm">
              <h2 className="font-semibold">Recently updated</h2>
              <Link to="/tickets?sort=-updatedAt" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">View all<ArrowRight size={15} aria-hidden /></Link>
            </div>
            <ul>
              {recent.data.data.map((ticket) => (
                <li key={ticket.id} className="border-b border-line last:border-0">
                  <Link to={`/tickets/${ticket.id}`} className="row-link flex items-center justify-between gap-4 px-5 py-4 hover:bg-canvas">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{ticket.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">{isAdmin && `${ticket.creator.name}, `}updated <Time iso={ticket.updatedAt} /></span>
                    </span>
                    <StatusBadge status={ticket.status} />
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination meta={recent.data.meta} onPage={setPage} />
          </section>
          <div className="space-y-6">
            <Breakdown title="By priority" param="priority" counts={byPriority} total={total} />
            <Breakdown title="By category" param="category" counts={byCategory} total={total} />
          </div>
        </div>
      )}
    </>
  )
}
