import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import { HealthBadge } from '../components/Badges.jsx'
import { ButtonLink } from '../components/Button.jsx'
import { Card, PageHeader } from '../components/Card.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useFetch } from '../hooks/useFetch.js'
import { plural } from '../utils/format.js'

export default function ServicesPage() {
  const { isAdmin } = useAuth()
  const { data: services, error, loading, reload } = useFetch(api.services, 'services')
  const manage = isAdmin && (
    <ButtonLink to="/manage/services" variant="secondary">
      Manage services
    </ButtonLink>
  )

  return (
    <>
      <PageHeader
        title="Services"
        description="What your team runs, and how it is doing right now."
      >
        {manage}
      </PageHeader>
      {loading && <Loading label="Loading services" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {services?.length === 0 && (
        <Card>
          <EmptyState title="No services yet">
            {isAdmin
              ? 'Add the first one from “Manage services”.'
              : 'An admin needs to add the first one.'}
          </EmptyState>
        </Card>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services?.map((service) => (
          <li
            key={service._id}
            className="relative flex flex-col rounded-lg border border-line bg-surface p-5 hover:border-muted"
          >
            <div className="flex items-start justify-between gap-3">
              <Link
                to={`/services/${service._id}`}
                className="min-w-0 font-semibold break-words after:absolute after:inset-0"
              >
                {service.name}
              </Link>
              <HealthBadge value={service.healthStatus} />
            </div>
            <p className="mt-2 mb-5 text-sm break-words text-muted">{service.description}</p>
            <p className="mt-auto border-t border-line pt-3 text-sm">
              <span className={service.activeIncidentCount ? 'font-medium' : 'text-muted'}>
                {service.activeIncidentCount} active
              </span>
              <span className="text-muted">
                , {plural(service.incidentCount, 'incident')} in total
              </span>
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}
