import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { get, setUnauthorizedHandler, tokenStore } from '../lib/api'
import { AuthContext, type Session } from '../lib/auth'
import type { User } from '../lib/types'
import { ErrorNote } from './ui'

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [token, setToken] = useState(tokenStore.get)
  const me = useQuery({
    queryKey: ['me', token],
    queryFn: () => get<User>('/auth/me').then((r) => r.data),
    enabled: token !== null,
    staleTime: 30_000, // pick up role changes made by an admin
  })

  const signOut = useCallback(() => {
    tokenStore.clear()
    setToken(null)
    client.clear() // never show one account's data to the next
  }, [client])

  const signIn = useCallback(
    (session: Session) => {
      client.clear()
      tokenStore.set(session.token)
      client.setQueryData(['me', session.token], session.user)
      setToken(session.token)
    },
    [client],
  )

  useEffect(() => setUnauthorizedHandler(signOut), [signOut])

  const user = token ? (me.data ?? null) : null
  const loading = token !== null && me.isPending
  const value = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading, signIn, signOut])

  if (token && me.isError && !me.data) {
    return (
      <div className="mx-auto max-w-md space-y-3 p-8">
        <ErrorNote error={me.error} />
        <button className="btn-secondary" onClick={() => me.refetch()}>Try again</button>
      </div>
    )
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
