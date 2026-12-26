import { Link } from 'react-router-dom'
import { formatDateTime, shortId, timeAgo } from '../utils/format.js'
import { SeverityBadge, StatusBadge } from './Badges.jsx'

const columns =
  'lg:grid lg:grid-cols-[5rem_minmax(0,1fr)_10rem_8rem_9rem_8.5rem] lg:items-center lg:gap-4'

// A table on large screens. On small ones each row stacks into a block, so
// nothing needs sideways scrolling.
export function IncidentList({ incidents }) {
  return (
    <div>
      <div className={`hidden border-b border-line px-5 py-2.5 text-sm text-muted ${columns}`}>
        <span>Severity</span>
        <span>Incident</span>
        <span>Service</span>
        <span>Status</span>
        <span>Assigned to</span>
        <span>Reported</span>
      </div>
      <ul className="divide-y divide-line">
        {incidents.map((incident) => (
          <li
            key={incident._id}
            className={`relative flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5 text-sm hover:bg-canvas/60 ${columns}`}
          >
            <span>
              <SeverityBadge value={incident.severity} />
            </span>
            <div className="order-first w-full min-w-0 lg:order-none">
              {/* The stretched ::after makes the whole row clickable. */}
              <Link
                to={`/incidents/${incident._id}`}
                className="block text-base font-medium after:absolute after:inset-0"
              >
                {incident.title}
              </Link>
              <span className="text-muted">
                <span className="font-mono text-xs">{shortId(incident._id)}</span>
                {incident.createdBy && <>, reported by {incident.createdBy.name}</>}
              </span>
            </div>
            <span className="truncate text-muted lg:text-ink">{incident.service?.name}</span>
            <span>
              <StatusBadge value={incident.status} />
            </span>
            <span className={`truncate ${incident.assignedTo ? '' : 'text-muted'}`}>
              {incident.assignedTo?.name ?? 'Unassigned'}
            </span>
            <span className="text-muted">
              <time dateTime={incident.createdAt} title={formatDateTime(incident.createdAt)}>
                {timeAgo(incident.createdAt)}
              </time>
              {incident.updatedAt && incident.updatedAt !== incident.createdAt && (
                <span className="hidden text-xs lg:block">
                  Updated {timeAgo(incident.updatedAt)}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
