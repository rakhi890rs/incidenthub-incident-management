import { CircleCheck, CircleDot, CircleX, Search, TriangleAlert } from 'lucide-react'

const badge =
  'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap'

// Each badge has text or an icon as well as a colour, so nothing depends on
// being able to tell red from green.
const severityStyles = {
  SEV1: 'bg-bad text-white',
  SEV2: 'bg-warn-soft text-warn',
  SEV3: 'bg-calm-soft text-calm',
}

export function SeverityBadge({ value }) {
  return <span className={`${badge} font-mono ${severityStyles[value]}`}>{value}</span>
}

const statusStyles = {
  Open: ['bg-surface text-ink ring-1 ring-inset ring-line', CircleDot],
  Investigating: ['bg-warn-soft text-warn', Search],
  Resolved: ['bg-good-soft text-good', CircleCheck],
}

export function StatusBadge({ value }) {
  const [style, Icon] = statusStyles[value]
  return (
    <span className={`${badge} ${style}`}>
      <Icon className="size-3.5" />
      {value}
    </span>
  )
}

const healthStyles = {
  Healthy: ['bg-good-soft text-good', CircleCheck],
  Degraded: ['bg-warn-soft text-warn', TriangleAlert],
  Down: ['bg-bad-soft text-bad', CircleX],
}

export function HealthBadge({ value }) {
  const [style, Icon] = healthStyles[value]
  return (
    <span className={`${badge} ${style}`}>
      <Icon className="size-3.5" />
      {value}
    </span>
  )
}
