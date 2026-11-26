import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Lock, Pencil, Send, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Pagination } from '../components/Pagination'
import { TicketForm, type TicketValues } from '../components/TicketForm'
import { Avatar, ErrorNote, Field, Loading, PageHeader, PriorityText, Select, StatusBadge, Time } from '../components/ui'
import { del, get, patch, post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { dateTime, label } from '../lib/format'
import { useToast } from '../lib/toast'
import { NEXT_STATUSES, PRIORITIES, type Activity, type Comment, type Status, type Ticket } from '../lib/types'

function describe({ type, metadata }: Activity) {
  switch (type) {
    case 'TICKET_CREATED': return 'created the ticket'
    case 'TICKET_UPDATED': return `updated ${Object.keys(metadata.changes ?? {}).join(', ')}`
    case 'STATUS_CHANGED': return `moved ${label(metadata.from!)} to ${label(metadata.to!)}`
    case 'TICKET_RESOLVED': return 'resolved the ticket'
    case 'COMMENT_ADDED': return 'added a comment'
    case 'TICKET_DELETED': return 'deleted the ticket'
  }
}

const COMMENTS_PER_PAGE = 5
const ACTIVITY_PER_PAGE = 5

function actionLabel(from: Status, to: Status) {
  if (to === 'IN_PROGRESS') return from === 'RESOLVED' ? 'Reopen ticket' : 'Start work'
  return to === 'RESOLVED' ? 'Mark as resolved' : 'Close ticket'
}

const Byline = ({ name, iso, staff = false, note }: { name: string; iso: string; staff?: boolean; note?: string }) => (
  <div className={`flex items-center gap-3 border-b border-line px-5 py-3 text-sm ${staff ? 'bg-brand-soft' : ''}`}>
    <Avatar name={name} staff={staff} />
    <p className="min-w-0">
      <span className="font-semibold break-words">{name}</span> {note}
      {staff && <span className="ml-1.5 rounded bg-brand px-1.5 py-0.5 text-xs font-medium text-white">Support</span>}
      <span className="block text-xs text-muted"><Time iso={iso} /></span>
    </p>
  </div>
)

export function TicketPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const client = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const path = `/tickets/${id}`

  const ticketQuery = useQuery({ queryKey: ['ticket', id], queryFn: () => get<Ticket>(path).then((r) => r.data) })
  const [commentPage, setCommentPage] = useState(1)
  const [activityPage, setActivityPage] = useState(1)
  const comments = useQuery({
    queryKey: ['comments', id, commentPage],
    queryFn: () => get<Comment[]>(`${path}/comments?limit=${COMMENTS_PER_PAGE}&page=${commentPage}`),
    placeholderData: keepPreviousData,
  })
  const activity = useQuery({
    queryKey: ['activity', id, activityPage],
    queryFn: () => get<Activity[]>(`${path}/activity?limit=${ACTIVITY_PER_PAGE}&page=${activityPage}`),
    placeholderData: keepPreviousData,
  })

  const refresh = () => {
    client.invalidateQueries()
    // Events are handled just after the response, so fetch the log once more.
    setTimeout(() => client.invalidateQueries({ queryKey: ['activity', id] }), 400)
  }
  const edit = useMutation({
    mutationFn: (values: TicketValues) => patch<Ticket>(path, values),
    onSuccess: () => { setEditing(false); toast('Changes saved'); refresh() },
  })
  const triage = useMutation({ mutationFn: (body: object) => patch<Ticket>(`${path}/triage`, body), onSuccess: () => toast('Ticket updated'), onSettled: refresh })
  const comment = useMutation({ mutationFn: (body: string) => post<Comment>(`${path}/comments`, { body }),
    onSuccess: () => {
      toast('Reply sent')
      // Jump to the page holding the new reply, which is always the last one.
      setCommentPage(Math.ceil(((comments.data?.meta.total ?? 0) + 1) / COMMENTS_PER_PAGE))
      refresh()
    }, })
  const remove = useMutation({
    mutationFn: () => del(path),
    onSuccess: () => {
      toast('Ticket deleted')
      navigate('/tickets', { replace: true })
      client.removeQueries({ queryKey: ['ticket', id] })
      client.invalidateQueries({ queryKey: ['tickets'] })
      client.invalidateQueries({ queryKey: ['stats'] })
    },
  })

  if (ticketQuery.isPending) return <Loading />
  if (ticketQuery.error) return <ErrorNote error={ticketQuery.error} />
  const ticket = ticketQuery.data
  const isAdmin = user?.role === 'ADMIN'
  const canEdit = !isAdmin && ticket.status === 'OPEN'
  const canDelete = isAdmin || ticket.status === 'OPEN'
  const closed = ticket.status === 'CLOSED'

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    comment.mutate(String(new FormData(form).get('body')), { onSuccess: () => form.reset() })
  }

  if (editing) {
    return (
      <>
        <PageHeader title="Edit ticket" text="Tickets can be edited until support starts work." />
        <TicketForm initial={ticket} submitLabel="Save changes" pending={edit.isPending} error={edit.error} onSubmit={edit.mutate} onCancel={() => { edit.reset(); setEditing(false) }} />
      </>
    )
  }

  return (
    <>
      <Link to="/tickets" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} aria-hidden />Back to tickets</Link>
      <div className="mt-4 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2"><StatusBadge status={ticket.status} /></div>
          <h1 className="text-2xl font-semibold break-words">{ticket.title}</h1>
        </div>
        <div className="flex gap-2">
          {canEdit && <button className="btn-secondary" onClick={() => setEditing(true)}><Pencil size={15} aria-hidden />Edit</button>}
          {canDelete && <button className="btn-secondary text-red-800" onClick={() => setConfirming(true)}><Trash2 size={15} aria-hidden />Delete</button>}
        </div>
      </div>
      <div className="mb-4 empty:hidden"><ErrorNote error={triage.error} /></div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-6">
          <article className="panel">
            <Byline name={ticket.creator.name} iso={ticket.createdAt} note="raised this ticket" />
            <p className="px-5 py-4 leading-relaxed break-words whitespace-pre-wrap">{ticket.description}</p>
          </article>

          <section>
            <h2 className="mb-3 font-semibold">Conversation</h2>
            <ErrorNote error={comments.error} />
            {comments.data?.data.length === 0 && <p className="text-sm text-muted">No replies yet.</p>}
            <ul className="space-y-4" aria-busy={comments.isPlaceholderData}>
              {comments.data?.data.map((item) => (
                <li key={item.id} className="panel overflow-hidden">
                  <Byline name={item.author.name} iso={item.createdAt} staff={item.author.role === 'ADMIN'} />
                  <p className="px-5 py-4 leading-relaxed break-words whitespace-pre-wrap">{item.body}</p>
                </li>
              ))}
            </ul>
            {comments.data && comments.data.meta.totalPages > 0 && (
              <div className="panel mt-4 overflow-hidden"><Pagination meta={comments.data.meta} onPage={setCommentPage} /></div>
            )}
            {closed ? (
              <p className="mt-4 flex items-center gap-2 rounded-lg border border-line px-4 py-3 text-sm text-muted"><Lock size={15} aria-hidden />This ticket is closed, so it cannot receive replies.</p>
            ) : (
              <form onSubmit={submitComment} className="panel mt-4 space-y-3 p-4">
                <ErrorNote error={comment.error} />
                <textarea className="field" name="body" aria-label="Your reply" placeholder="Write a reply" rows={4} required maxLength={2000} />
                <div className="flex justify-end">
                  <button className="btn-primary" disabled={comment.isPending}><Send size={15} aria-hidden />{comment.isPending ? 'Sending…' : 'Send reply'}</button>
                </div>
              </form>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          {isAdmin && !closed && (
            <section className="panel">
              <h2 className="panel-title">Manage</h2>
              <div className="space-y-4 p-5">
                <div className="grid gap-2">
                  {NEXT_STATUSES[ticket.status].map((status, index) => (
                    <button key={status} className={index === 0 ? 'btn-primary' : 'btn-secondary'} disabled={triage.isPending} onClick={() => triage.mutate({ status })}>
                      {actionLabel(ticket.status, status)}
                    </button>
                  ))}
                </div>
                <Field title="Priority">
                  <Select options={PRIORITIES} value={ticket.priority} disabled={triage.isPending} onChange={(priority) => triage.mutate({ priority })} />
                </Field>
              </div>
            </section>
          )}
          <section className="panel">
            <h2 className="panel-title">Details</h2>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3.5 p-5 text-sm">
              <dt className="text-muted">Raised by</dt><dd className="break-words">{ticket.creator.name}</dd>
              {isAdmin && <><dt className="text-muted">Email</dt><dd className="break-all">{ticket.creator.email}</dd></>}
              <dt className="text-muted">Priority</dt><dd><PriorityText priority={ticket.priority} /></dd>
              <dt className="text-muted">Category</dt><dd>{label(ticket.category)}</dd>
              <dt className="text-muted">Created</dt><dd>{dateTime(ticket.createdAt)}</dd>
              <dt className="text-muted">Updated</dt><dd>{dateTime(ticket.updatedAt)}</dd>
            </dl>
          </section>
          <section className="panel">
            <h2 className="panel-title">Activity</h2>
            <div className="p-5">
              <ErrorNote error={activity.error} />
              <ol aria-busy={activity.isPlaceholderData} className="space-y-5 border-l border-line text-sm">
                {activity.data?.data.map((item) => (
                  <li key={item.id} className="relative pl-5">
                    <span aria-hidden className="absolute top-1.5 -left-[4.5px] size-2 rounded-full bg-brand ring-4 ring-white" />
                    <span className="font-medium">{item.actor.name}</span> {describe(item)}
                    <span className="block text-xs text-muted"><Time iso={item.createdAt} /></span>
                  </li>
                ))}
              </ol>
            </div>
            {activity.data && <Pagination compact meta={activity.data.meta} onPage={setActivityPage} />}
          </section>
        </aside>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Delete this ticket?"
          text="The ticket and its replies will be permanently removed. This cannot be undone."
          confirmLabel="Delete ticket"
          pending={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate()}
          onClose={() => { remove.reset(); setConfirming(false) }}
        />
      )}
    </>
  )
}
