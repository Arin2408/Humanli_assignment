import { ChevronDown, CircleAlert, Inbox, Ticket as TicketIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { dateTime, initials, label, timeAgo } from '../lib/format'
import type { Priority, Status } from '../lib/types'

const statusStyle: Record<Status, { badge: string; dot: string }> = {
  OPEN: { badge: 'bg-sky-50 text-sky-900', dot: 'bg-sky-600' },
  IN_PROGRESS: { badge: 'bg-amber-50 text-amber-900', dot: 'bg-amber-500' },
  RESOLVED: { badge: 'bg-emerald-50 text-emerald-900', dot: 'bg-emerald-600' },
  CLOSED: { badge: 'bg-zinc-100 text-zinc-700', dot: 'bg-zinc-400' },
}

export const StatusDot = ({ status }: { status: Status }) => (
  <span aria-hidden className={`size-2 shrink-0 rounded-full ${statusStyle[status].dot}`} />
)

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap ${statusStyle[status].badge}`}>
    <StatusDot status={status} />
    {label(status)}
  </span>
)

const priorityLevel: Record<Priority, { bars: number; color: string; text: string }> = {
  LOW: { bars: 1, color: 'bg-zinc-400', text: 'text-muted' },
  MEDIUM: { bars: 2, color: 'bg-zinc-600', text: '' },
  HIGH: { bars: 3, color: 'bg-orange-600', text: 'font-medium text-orange-800' },
  URGENT: { bars: 4, color: 'bg-red-700', text: 'font-semibold text-red-800' },
}

export const PriorityText = ({ priority }: { priority: Priority }) => {
  const { bars, color, text } = priorityLevel[priority]
  return (
    <span className={`inline-flex items-center gap-2 text-sm ${text}`}>
      <span aria-hidden className="flex items-end gap-0.5">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} style={{ height: 3 + n * 2 }} className={`w-[3px] rounded-sm ${n <= bars ? color : 'bg-line'}`} />
        ))}
      </span>
      {label(priority)}
    </span>
  )
}

export const Avatar = ({ name, staff = false }: { name: string; staff?: boolean }) => (
  <span aria-hidden className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${staff ? 'bg-brand text-white' : 'bg-brand-soft text-brand-dark'}`}>
    {initials(name)}
  </span>
)

export const Logo = ({ light = false }: { light?: boolean }) => (
  <span className={`flex items-center gap-2.5 font-semibold tracking-tight ${light ? 'text-white' : ''}`}>
    <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white"><TicketIcon size={17} aria-hidden /></span>
    Mini Helpdesk
  </span>
)

export const Time = ({ iso }: { iso: string }) => <time dateTime={iso} title={dateTime(iso)}>{timeAgo(iso)}</time>

export const ErrorNote = ({ error }: { error: Error | null }) =>
  error && (
    <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-900">
      <CircleAlert size={17} className="mt-0.5 shrink-0" aria-hidden />
      {error.message}
    </p>
  )

export const Loading = ({ rows = 4 }: { rows?: number }) => (
  <div role="status" className="panel animate-pulse space-y-5 p-5">
    <span className="sr-only">Loading</span>
    {Array.from({ length: rows }, (_, i) => <div key={i} className="h-5 rounded bg-canvas" />)}
  </div>
)

export const Empty = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => (
  <div className="panel flex flex-col items-center px-6 py-14 text-center">
    <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand"><Inbox size={22} aria-hidden /></span>
    <h2 className="font-semibold">{title}</h2>
    <p className="mt-1 mb-5 max-w-sm text-sm text-muted">{text}</p>
    {action}
  </div>
)

export const PageHeader = ({ title, text, action }: { title: string; text?: string; action?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
    </div>
    {action}
  </div>
)

export const Field = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <label className="block space-y-1.5">
    <span className="text-sm font-medium">{title}</span>
    {children}
    {hint && <span className="block text-xs text-muted">{hint}</span>}
  </label>
)

interface SelectProps {
  name?: string
  ariaLabel?: string
  value?: string
  defaultValue?: string
  options: readonly (string | readonly [value: string, text: string])[]
  empty?: string
  disabled?: boolean
  onChange?: (value: string) => void
}

export const Select = ({ name, ariaLabel, value, defaultValue, options, empty, disabled, onChange }: SelectProps) => (
  <span className="relative block">
    <select
      className="select"
      name={name}
      aria-label={ariaLabel}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onChange={onChange && ((e) => onChange(e.target.value))}
    >
      {empty !== undefined && <option value="">{empty}</option>}
      {options.map((option) => {
        const [key, text] = typeof option === 'string' ? [option, label(option)] : option
        return <option key={key} value={key}>{text}</option>
      })}
    </select>
    <ChevronDown size={16} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
  </span>
)
