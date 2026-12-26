import { Logo } from './Logo.jsx'

export default function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="flex flex-col justify-between gap-10 bg-ink px-6 py-6 text-white lg:p-12">
        <Logo />
        <div className="hidden max-w-md lg:block">
          <p className="text-3xl leading-snug font-semibold text-balance">
            When something breaks, everyone should know who has it.
          </p>
          <p className="mt-4 text-white/70">
            Report an incident, see who is working on it, and keep the fix for next time.
          </p>
        </div>
        <span className="hidden lg:block" />
      </aside>
      <main className="flex items-start justify-center px-6 py-10 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 mb-6 text-muted">{description}</p>
          {children}
          <p className="mt-6 text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  )
}
