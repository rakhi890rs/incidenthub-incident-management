import { LoaderCircle } from 'lucide-react'
import { Button } from './Button.jsx'

export function Loading({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 px-6 py-16 text-muted">
      <LoaderCircle className="size-5 animate-spin" />
      {label}
    </div>
  )
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="px-6 py-12 text-center">
      <p className="font-medium">{error.message}</p>
      {onRetry && error.status !== 404 && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
