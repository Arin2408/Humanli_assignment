import { CircleCheck } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ToastContext } from '../lib/toast'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string } | null>(null)
  const show = useCallback((text: string) => setToast({ text }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-30 flex justify-center">
        {toast && (
          <p className="toast flex items-center gap-2.5 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg">
            <CircleCheck size={17} aria-hidden className="text-emerald-400" />
            {toast.text}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  )
}
