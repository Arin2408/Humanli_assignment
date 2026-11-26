import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Avatar, Empty, ErrorNote, Loading, PageHeader, Select } from '../components/ui'
import { Pagination } from '../components/Pagination'
import { get, patch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { plural } from '../lib/format'
import { useToast } from '../lib/toast'
import type { Account } from '../lib/types'

const ROLES = ['USER', 'ADMIN'] as const

export function UsersPage() {
  const { user } = useAuth()
  const toast = useToast()
  const client = useQueryClient()
  const [text, setText] = useState('')
  const [filters, setFilters] = useState({ search: '', role: '', page: 1 })
  const [target, setTarget] = useState<Account | null>(null)
  const isAdmin = user?.role === 'ADMIN'

  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => (f.search === text.trim() ? f : { ...f, search: text.trim(), page: 1 })), 300)
    return () => clearTimeout(timer)
  }, [text])

  const query = new URLSearchParams({ page: String(filters.page) })
  if (filters.search) query.set('search', filters.search)
  if (filters.role) query.set('role', filters.role)
  const { data, error, isPending, isPlaceholderData } = useQuery({
    queryKey: ['users', query.toString()],
    queryFn: () => get<Account[]>(`/users?${query}`),
    placeholderData: keepPreviousData,
    enabled: isAdmin,
  })

  const nextRole = target?.role === 'ADMIN' ? 'USER' : 'ADMIN'
  const change = useMutation({
    mutationFn: (account: Account) => patch<Account>(`/users/${account.id}/role`, { role: nextRole }),
    onSuccess: (account) => {
      setTarget(null)
      toast(`${account.name} is now ${account.role === 'ADMIN' ? 'an admin' : 'a user'}`)
      client.invalidateQueries({ queryKey: ['users'] })
    },
  })

  if (!isAdmin) return <Navigate to="/dashboard" replace />
  return (
    <>
      <PageHeader title="Users" text={data && plural(data.meta.total, 'account')} />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <span className="relative block">
          <Search size={16} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input className="field pl-9" type="search" aria-label="Search users" placeholder="Search name or email" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} />
        </span>
        <Select ariaLabel="Role" empty="Any role" options={ROLES} value={filters.role} onChange={(role) => setFilters((f) => ({ ...f, role, page: 1 }))} />
      </div>
      <ErrorNote error={error} />
      {isPending && <Loading rows={6} />}
      {data?.data.length === 0 && <Empty title="No accounts found" text="Try a different search or role." />}
      {data && data.data.length > 0 && (
        <div className="panel overflow-hidden" aria-busy={isPlaceholderData}>
        <ul>
          {data.data.map((account) => (
            <li key={account.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line px-5 py-4 last:border-0">
              <div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
                <Avatar name={account.name} staff={account.role === 'ADMIN'} />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-semibold">{account.name}{account.id === user.id && <span className="font-normal text-muted"> (you)</span>}</p>
                  <p className="truncate text-xs text-muted">{account.email}</p>
                </div>
              </div>
              <p className="text-xs text-muted sm:w-52">{plural(account._count.tickets, 'ticket')}, joined {new Date(account.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
              <span className={`w-16 rounded-md px-2 py-1 text-center text-xs font-semibold ${account.role === 'ADMIN' ? 'bg-brand text-white' : 'bg-brand-soft text-brand-dark'}`}>
                {account.role === 'ADMIN' ? 'Admin' : 'User'}
              </span>
              <button
                className="btn-secondary sm:w-36"
                disabled={account.id === user.id}
                title={account.id === user.id ? 'You cannot change your own role' : undefined}
                onClick={() => setTarget(account)}
              >
                {account.role === 'ADMIN' ? 'Remove admin' : 'Make admin'}
              </button>
            </li>
          ))}
        </ul>
        <Pagination meta={data.meta} onPage={(page) => setFilters((f) => ({ ...f, page }))} />
        </div>
      )}
      {target && (
        <ConfirmDialog
          title={nextRole === 'ADMIN' ? `Make ${target.name} an admin?` : `Remove admin access from ${target.name}?`}
          text={nextRole === 'ADMIN' ? 'They will see every ticket and can manage tickets and roles.' : 'They will only see their own tickets.'}
          confirmLabel={nextRole === 'ADMIN' ? 'Make admin' : 'Remove admin'}
          pendingLabel="Saving…"
          danger={nextRole === 'USER'}
          pending={change.isPending}
          error={change.error}
          onConfirm={() => change.mutate(target)}
          onClose={() => { change.reset(); setTarget(null) }}
        />
      )}
    </>
  )
}
