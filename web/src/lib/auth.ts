import { createContext, useContext } from 'react'
import type { User } from './types'

export interface Session { token: string; user: User }

export interface AuthValue {
  user: User | null
  loading: boolean
  signIn: (session: Session) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
