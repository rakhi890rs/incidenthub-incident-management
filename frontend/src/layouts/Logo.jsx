export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-semibold text-white">
      <svg viewBox="0 0 28 20" className="h-5 w-7" aria-hidden="true">
        <path
          d="M2 11h6l3-8 5 15 3-7h7"
          fill="none"
          stroke="var(--color-signal)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      IncidentHub
    </span>
  )
}
