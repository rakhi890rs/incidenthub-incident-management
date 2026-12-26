import { PencilLine } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { HealthBadge } from '../components/Badges.jsx'
import { Button, ButtonLink } from '../components/Button.jsx'
import { Card, PageHeader } from '../components/Card.jsx'
import { PastFixes } from '../components/PastFixes.jsx'
import { ServiceFormModal } from '../components/ServiceForm.jsx'
import { ErrorState, Loading } from '../components/States.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatDateTime } from '../utils/format.js'

export default function ServiceDetailsPage() {
  const { id } = useParams()
  const { isAdmin } = useAuth()
  const { data: service, error, loading, reload } = useFetch(() => api.service(id), id)
  const [editing, setEditing] = useState(false)

  if (loading) return <Loading label="Loading service" />
  if (error) return <ErrorState error={error} onRetry={reload} />

  return (
    <>
      <PageHeader title={service.name} description={service.description}>
        {isAdmin && (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <PencilLine className="size-4" />
            Edit
          </Button>
        )}
        <ButtonLink to={`/incidents/new?service=${id}`} variant="secondary">
          Report a problem
        </ButtonLink>
      </PageHeader>

      <Card className="mb-6">
        <dl className="grid grid-cols-2 gap-5 p-5 text-sm lg:grid-cols-5">
          <Fact label="Health">
            <HealthBadge value={service.healthStatus} />
          </Fact>
          <Fact label="Active incidents">{service.activeIncidentCount}</Fact>
          <Fact label="All incidents">
            <Link to={`/incidents?service=${id}`} className="text-accent underline">
              View {service.incidentCount}
            </Link>
          </Fact>
          <Fact label="Added">{formatDateTime(service.createdAt)}</Fact>
          <Fact label="Last updated">{formatDateTime(service.updatedAt)}</Fact>
        </dl>
      </Card>

      <PastFixes serviceId={id} title="Previous incidents and fixes" />

      {editing && (
        <ServiceFormModal service={service} onClose={() => setEditing(false)} onSaved={reload} />
      )}
    </>
  )
}

function Fact({ label, children }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  )
}
