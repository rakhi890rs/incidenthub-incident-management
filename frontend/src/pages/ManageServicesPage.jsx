import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'
import { HealthBadge } from '../components/Badges.jsx'
import { Button } from '../components/Button.jsx'
import { Card, PageHeader } from '../components/Card.jsx'
import { ServiceFormModal } from '../components/ServiceForm.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useFetch } from '../hooks/useFetch.js'
import { formatDateTime } from '../utils/format.js'

export default function ManageServicesPage() {
  const { data: services, error, loading, reload } = useFetch(api.services, 'services')
  // null: closed, 'new': adding, or the service being edited
  const [editing, setEditing] = useState(null)

  return (
    <>
      <PageHeader
        title="Manage services"
        description="Add services and keep their health up to date."
      >
        <Button onClick={() => setEditing('new')}>
          <Plus className="size-4" />
          Add service
        </Button>
      </PageHeader>

      <Card>
        {loading && <Loading label="Loading services" />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {services?.length === 0 && (
          <EmptyState title="No services yet">
            Add the first one, and your team can start reporting incidents for it.
          </EmptyState>
        )}
        <ul className="divide-y divide-line">
          {services?.map((service) => (
            <li
              key={service._id}
              className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3.5"
            >
              <div className="min-w-0 grow basis-60">
                <Link to={`/services/${service._id}`} className="font-medium hover:underline">
                  {service.name}
                </Link>
                <p className="text-sm break-words text-muted">{service.description}</p>
              </div>
              <span className="w-24">
                <HealthBadge value={service.healthStatus} />
              </span>
              <span className="text-sm text-muted">
                Updated {formatDateTime(service.updatedAt)}
              </span>
              <Button
                variant="secondary"
                aria-label={`Edit ${service.name}`}
                onClick={() => setEditing(service)}
              >
                Edit
              </Button>
            </li>
          ))}
        </ul>
      </Card>

      {editing && (
        <ServiceFormModal
          service={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </>
  )
}
