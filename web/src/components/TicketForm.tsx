import type { FormEvent } from 'react'
import { CATEGORIES, PRIORITIES, type Ticket } from '../lib/types'
import { ErrorNote, Field, Select } from './ui'

export type TicketValues = Pick<Ticket, 'title' | 'description' | 'category' | 'priority'>

interface Props {
  initial?: TicketValues
  submitLabel: string
  pending: boolean
  error: Error | null
  onSubmit: (values: TicketValues) => void
  onCancel: () => void
}

export function TicketForm({ initial, submitLabel, pending, error, onSubmit, onCancel }: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(Object.fromEntries(new FormData(event.currentTarget)) as unknown as TicketValues)
  }

  return (
    <form onSubmit={submit} className="panel max-w-3xl space-y-5 p-5 sm:p-7">
      <ErrorNote error={error} />
      <Field title="Title" hint="A short summary, at least 5 characters">
        <input className="field" name="title" required minLength={5} maxLength={140} defaultValue={initial?.title} />
      </Field>
      <Field title="Description" hint="What happened, and what did you expect?">
        <textarea className="field" name="description" rows={7} required minLength={10} maxLength={5000} defaultValue={initial?.description} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field title="Category"><Select name="category" options={CATEGORIES} defaultValue={initial?.category ?? 'GENERAL'} /></Field>
        <Field title="Priority"><Select name="priority" options={PRIORITIES} defaultValue={initial?.priority ?? 'MEDIUM'} /></Field>
      </div>
      <div className="flex gap-3 border-t border-line pt-5">
        <button className="btn-primary" disabled={pending}>{pending ? 'Saving…' : submitLabel}</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
