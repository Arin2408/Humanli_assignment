import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate } from 'react-router-dom'
import { TicketForm, type TicketValues } from '../components/TicketForm'
import { PageHeader } from '../components/ui'
import { post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import type { Ticket } from '../lib/types'

export function NewTicketPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const client = useQueryClient()
  const create = useMutation({
    mutationFn: (values: TicketValues) => post<Ticket>('/tickets', values),
    onSuccess: (ticket) => {
      toast('Ticket submitted')
      client.invalidateQueries()
      navigate(`/tickets/${ticket.id}`, { replace: true })
    },
  })
  if (user?.role === 'ADMIN') return <Navigate to="/tickets" replace />

  return (
    <>
      <PageHeader title="New ticket" text="Tell us what is wrong and our support team will pick it up." />
      <TicketForm submitLabel="Submit ticket" pending={create.isPending} error={create.error} onSubmit={create.mutate} onCancel={() => navigate('/tickets')} />
    </>
  )
}
