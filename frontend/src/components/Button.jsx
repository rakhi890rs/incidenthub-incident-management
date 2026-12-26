import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

const base =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-60'

const variants = {
  primary: 'bg-ink text-white hover:bg-[#2c3a32]',
  secondary: 'border border-line bg-surface text-ink hover:bg-canvas',
}

export function Button({ variant = 'primary', busy = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`${base} ${variants[variant]} ${className}`}
      disabled={busy}
      {...props}
    >
      {busy && <LoaderCircle className="size-4 animate-spin" />}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'primary', className = '', ...props }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
}
