import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatDateTime } from '../utils/format.js'
import { SeverityBadge } from './Badges.jsx'
import { Card } from './Card.jsx'
import { EmptyState, ErrorState, Loading } from './States.jsx'

export function PastFixes({ serviceId, excludeId, title = 'Past fixes for this service' }) {
  const { data, error, loading, reload } = useFetch(
    () => api.resolvedIncidents(serviceId),
    serviceId,
  )
  const incidents = data?.filter((incident) => incident._id !== excludeId)

  return (
    <Card title={title}>
      {loading && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {incidents?.length === 0 && (
        <EmptyState title="No past fixes yet">
          Once an incident for this service is resolved, its cause and fix will appear here.
        </EmptyState>
      )}
      {incidents?.length > 0 && (
        <ul className="divide-y divide-line">
          {incidents.map((incident) => (
            <li key={incident._id}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-start gap-3 px-5 py-3.5 hover:bg-canvas/60 [&::-webkit-details-marker]:hidden">
                  <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted group-open:rotate-90" />
                  <span className="min-w-0 grow">
                    <span className="block font-medium">{incident.title}</span>
                    <span className="text-sm text-muted">
                      Resolved {formatDateTime(incident.resolvedAt)}
                    </span>
                  </span>
                  <SeverityBadge value={incident.severity} />
                </summary>
                <div className="space-y-3 px-5 pb-4 pl-12 text-sm break-words">
                  <dl className="space-y-3">
                    <div>
                      <dt className="font-medium">Root cause</dt>
                      <dd className="text-muted">{incident.rootCause}</dd>
                    </div>
                    <div>
                      <dt className="font-medium">Fix</dt>
                      <dd className="text-muted">{incident.resolutionDetails}</dd>
                    </div>
                  </dl>
                  <Link
                    to={`/incidents/${incident._id}`}
                    className="inline-block text-accent underline"
                  >
                    Open this incident
                  </Link>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
