import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from './Button.jsx'

// Built on the browser's own <dialog>, which keeps keyboard focus inside and
// closes on Escape. Render it only while it should be open.
export function Modal({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg bg-surface p-0 text-ink shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 p-2">
          <X className="size-5 text-muted hover:text-ink" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}

export function ConfirmDialog({ title, confirmLabel, busy, onConfirm, onClose, children }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-muted">{children}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button busy={busy} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
