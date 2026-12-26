import { useId } from 'react'

export const inputClass =
  'w-full min-h-10 rounded-md border border-line bg-surface px-3 py-2 text-base sm:text-sm placeholder:text-muted/70 aria-invalid:border-bad'

// A label, a control and its error message, connected for screen readers.
// "as" picks the control: input, textarea or select.
export function Field({ label, error, hint, as: Control = 'input', children, ...props }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <Control
        id={id}
        className={inputClass}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      >
        {children}
      </Control>
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-bad' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

export function FormError({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
      {message}
    </p>
  )
}
