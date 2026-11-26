import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { get, patch } from '../lib/api'
import type { Notification } from '../lib/types'
import { Pagination } from './Pagination'
import { ErrorNote, Time } from './ui'

export function Notifications() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const client = useQueryClient()
  const [page, setPage] = useState(1)
  const { data, error } = useQuery({
    queryKey: ['notifications', page],
    queryFn: () => get<Notification[]>(`/notifications?limit=5&page=${page}`),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  })
  const read = useMutation({
    mutationFn: (id: string) => patch(`/notifications/${id}/read`),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications'] }),
  })

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function select(item: Notification) {
    if (!item.readAt) read.mutate(item.id)
    setOpen(false)
    if (item.ticketId) navigate(`/tickets/${item.ticketId}`)
  }

  const unread = data?.meta.unread ?? 0
  return (
    <div ref={root} className="sm:relative">
      <button
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="btn-secondary relative w-10 px-0"
      >
        <Bell size={18} aria-hidden />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-red-700 px-1 text-center text-[11px] leading-5 text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="popover absolute top-full right-4 left-4 z-30 mt-2 overflow-hidden sm:right-0 sm:left-auto sm:w-96">
          <h2 className="panel-title">Notifications</h2>
          <div className="max-h-96 overflow-auto">
            <div className="px-5 py-3 empty:hidden"><ErrorNote error={error} /></div>
            {data?.data.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">You have no notifications yet.</p>}
            {data?.data.map((item) => (
              <button key={item.id} onClick={() => select(item)} className="flex w-full gap-3 border-b border-line px-5 py-3.5 text-left text-sm last:border-0 hover:bg-canvas">
                <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${item.readAt ? 'bg-line' : 'bg-brand'}`} />
                <span className="min-w-0">
                  <span className={`block break-words ${item.readAt ? 'text-muted' : 'font-medium'}`}>{item.message}</span>
                  <span className="mt-0.5 block text-xs text-muted"><Time iso={item.createdAt} /></span>
                </span>
              </button>
            ))}
          </div>
          {data && <Pagination compact meta={data.meta} onPage={setPage} />}
        </div>
      )}
    </div>
  )
}
