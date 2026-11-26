import { useEffect, useRef } from 'react'
import { ErrorNote } from './ui'

interface Props {
  title: string
  text: string
  confirmLabel: string
  pendingLabel?: string
  danger?: boolean
  pending: boolean
  error: Error | null
  onConfirm: () => void
  onClose: () => void
}

/** Mount to open. The native dialog provides the focus trap and Escape handling. */
export function ConfirmDialog({ title, text, confirmLabel, pendingLabel = 'Deleting…', danger = true, pending, error, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog ref={ref} aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); onClose() }} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-6 text-ink">
      <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 mb-5 text-sm text-muted">{text}</p>
      <ErrorNote error={error} />
      <div className="mt-5 flex justify-end gap-3">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className={danger ? 'btn-danger' : 'btn-primary'} disabled={pending} onClick={onConfirm}>{pending ? pendingLabel : confirmLabel}</button>
      </div>
    </dialog>
  )
}
