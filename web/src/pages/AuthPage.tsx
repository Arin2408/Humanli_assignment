import { useMutation } from '@tanstack/react-query'
import { CircleCheck, Eye, EyeOff, MessageSquare, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ErrorNote, Field, Logo } from '../components/ui'
import { post } from '../lib/api'
import { useAuth, type Session } from '../lib/auth'

const STEPS = [
  { Icon: Send, text: 'Raise a ticket with its category and priority' },
  { Icon: MessageSquare, text: 'Talk to support in one thread' },
  { Icon: CircleCheck, text: 'Get notified when the status changes' },
]

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, signIn } = useAuth()
  const [visible, setVisible] = useState(false)
  const from = (useLocation().state as { from?: string } | null)?.from
  const auth = useMutation({
    mutationFn: (body: object) => post<Session>(`/auth/${mode}`, body),
    onSuccess: signIn,
  })
  if (user) return <Navigate to={from ?? '/dashboard'} replace />

  const registering = mode === 'register'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    auth.mutate(Object.fromEntries(new FormData(event.currentTarget)))
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <Logo light />
        <div className="max-w-md">
          <p className="text-4xl leading-tight font-semibold tracking-tight text-balance">Every support request, tracked from open to resolved.</p>
          <ol className="mt-10 space-y-5 text-sm text-zinc-300">
            {STEPS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ink-soft text-emerald-300"><Icon size={18} aria-hidden /></span>
                {text}
              </li>
            ))}
          </ol>
        </div>
        <p className="text-sm text-zinc-400">Support ticket management</p>
      </aside>
      <main className="flex flex-col justify-center bg-white px-6 py-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-semibold">{registering ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1.5 mb-7 text-sm text-muted">
            {registering ? 'Raise tickets and follow their progress.' : 'Log in to continue.'}
          </p>
          <form onSubmit={submit} className="space-y-4">
            <ErrorNote error={auth.error} />
            {registering && (
              <Field title="Name"><input className="field" name="name" autoComplete="name" required minLength={2} maxLength={80} /></Field>
            )}
            <Field title="Email"><input className="field" name="email" type="email" autoComplete="email" required /></Field>
            <Field title="Password" hint={registering ? 'At least 8 characters' : undefined}>
              <span className="relative block">
                <input
                  className="field pr-11" name="password" type={visible ? 'text' : 'password'} required minLength={registering ? 8 : 1}
                  autoComplete={registering ? 'new-password' : 'current-password'}
                />
                <button
                  type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink"
                >
                  {visible ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                </button>
              </span>
            </Field>
            <button className="btn-primary w-full" disabled={auth.isPending}>
              {auth.isPending ? 'Please wait…' : registering ? 'Create account' : 'Log in'}
            </button>
          </form>
          <p className="mt-7 text-sm text-muted">
            {registering ? 'Already have an account? ' : 'New here? '}
            <Link className="font-semibold text-brand hover:underline" to={registering ? '/login' : '/register'} state={{ from }}>
              {registering ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
