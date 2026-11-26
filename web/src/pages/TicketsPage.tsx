import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { MessageSquare, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Avatar, Empty, ErrorNote, Loading, PageHeader, PriorityText, Select, StatusBadge, Time } from '../components/ui'
import { Pagination } from '../components/Pagination'
import { get } from '../lib/api'
import { useAuth } from '../lib/auth'
import { label, plural } from '../lib/format'
import { CATEGORIES, PRIORITIES, STATUSES, type Ticket } from '../lib/types'

const SORTS = [
  ['-createdAt', 'Newest first'],
  ['createdAt', 'Oldest first'],
  ['-updatedAt', 'Recently updated'],
  ['-priority', 'Highest priority'],
  ['status', 'Status'],
] as const

const Comments = ({ ticket }: { ticket: Ticket }) => {
  const count = ticket._count?.comments ?? 0
  return count > 0 && (
    <span className="inline-flex items-center gap-1" aria-label={plural(count, 'comment')}><MessageSquare size={13} aria-hidden />{count}</span>
  )
}

export function TicketsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  // Filters live in the URL so a view can be bookmarked and survives going back.
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') ?? '')
  const query = params.toString()
  const { data, error, isPending, isPlaceholderData } = useQuery({
    queryKey: ['tickets', query],
    queryFn: () => get<Ticket[]>(`/tickets?${query}`),
    placeholderData: keepPreviousData,
  })

  function set(key: string, value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
      return next
    }, { replace: true })
  }

  useEffect(() => {
    if (search.trim() === (params.get('search') ?? '')) return
    const timer = setTimeout(() => set('search', search.trim()), 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only typing should trigger a search
  }, [search])

  const status = params.get('status') ?? ''
  const filtered = ['status', 'priority', 'category', 'search'].some((key) => params.has(key))
  const clear = () => {
    setSearch('')
    setParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title={isAdmin ? 'All tickets' : 'My tickets'}
        text={data && plural(data.meta.total, filtered ? 'matching ticket' : 'ticket')}
        action={!isAdmin && <Link to="/tickets/new" className="btn-primary sm:hidden"><Plus size={17} aria-hidden />New ticket</Link>}
      />

      <div role="group" aria-label="Status" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {['', ...STATUSES].map((value) => (
          <button
            key={value}
            aria-pressed={status === value}
            onClick={() => set('status', value)}
            className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap ${status === value ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {value ? label(value) : 'All'}
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_11rem_11rem_12rem]">
        <span className="relative block sm:col-span-3 lg:col-span-1">
          <Search size={16} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input className="field pl-9" type="search" aria-label="Search" placeholder="Search tickets" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} />
        </span>
        <Select ariaLabel="Priority" empty="Any priority" options={PRIORITIES} value={params.get('priority') ?? ''} onChange={(v) => set('priority', v)} />
        <Select ariaLabel="Category" empty="Any category" options={CATEGORIES} value={params.get('category') ?? ''} onChange={(v) => set('category', v)} />
        <Select ariaLabel="Sort" options={SORTS} value={params.get('sort') ?? '-createdAt'} onChange={(v) => set('sort', v)} />
      </div>

      <ErrorNote error={error} />
      {isPending && <Loading rows={6} />}
      {data?.data.length === 0 && (filtered ? (
        <Empty title="No matching tickets" text="Nothing matches these filters." action={<button className="btn-secondary" onClick={clear}>Clear filters</button>} />
      ) : isAdmin ? (
        <Empty title="The queue is empty" text="New tickets will appear here as users submit them." />
      ) : (
        <Empty title="No tickets yet" text="Submit a ticket when you need help, and follow its progress here." action={<Link to="/tickets/new" className="btn-primary">New ticket</Link>} />
      ))}
      {data && data.data.length > 0 && (
        <div className="panel overflow-hidden" aria-busy={isPlaceholderData}>
          <table className="hidden w-full text-left text-sm md:table">
            <thead className="border-b border-line bg-canvas text-xs text-muted">
              <tr>
                {['Ticket', ...(isAdmin ? ['Raised by'] : []), 'Status', 'Priority', 'Category', 'Created'].map((heading) => (
                  <th key={heading} className="px-5 py-3 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.data.map((ticket) => (
                <tr key={ticket.id} className="row-link relative border-b border-line last:border-0 hover:bg-canvas">
                  <td className="max-w-80 px-5 py-4">
                    {/* The link covers the row, so the whole row is clickable. */}
                    <Link to={`/tickets/${ticket.id}`} className="block truncate font-semibold after:absolute after:inset-0">{ticket.title}</Link>
                    <span className="mt-1 flex items-center gap-3 text-xs text-muted empty:hidden"><Comments ticket={ticket} /></span>
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-4"><span className="flex max-w-44 items-center gap-2.5"><Avatar name={ticket.creator.name} /><span className="truncate">{ticket.creator.name}</span></span></td>
                  )}
                  <td className="px-5 py-4"><StatusBadge status={ticket.status} /></td>
                  <td className="px-5 py-4"><PriorityText priority={ticket.priority} /></td>
                  <td className="px-5 py-4">{label(ticket.category)}</td>
                  <td className="px-5 py-4 whitespace-nowrap text-muted"><Time iso={ticket.createdAt} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="md:hidden">
            {data.data.map((ticket) => (
              <li key={ticket.id} className="border-b border-line last:border-0">
                <Link to={`/tickets/${ticket.id}`} className="block space-y-2.5 p-4">
                  <span className="block font-semibold break-words">{ticket.title}</span>
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-2"><StatusBadge status={ticket.status} /><PriorityText priority={ticket.priority} /></span>
                  <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                    {isAdmin && <span>{ticket.creator.name}</span>} <Time iso={ticket.createdAt} /> <Comments ticket={ticket} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination meta={data.meta} onPage={(page) => set('page', String(page))} />
        </div>
      )}
    </>
  )
}
