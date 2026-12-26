import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { ToastContext } from './contexts.js'

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (message, kind = 'success') => {
      const id = nextId.current++
      // Showing the same message twice at once would only be noise.
      setToasts((list) => [...list.filter((t) => t.message !== message), { id, message, kind }])
      setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4000)
    },
    [dismiss],
  )

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2"
      >
        {toasts.map(({ id, message, kind }) => (
          <div
            key={id}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-lg"
          >
            {kind === 'error' ? (
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-[#ff9a8f]" />
            ) : (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-[#7fd6a6]" />
            )}
            <span className="grow">{message}</span>
            <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss message">
              <X className="size-4 text-white/70 hover:text-white" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
