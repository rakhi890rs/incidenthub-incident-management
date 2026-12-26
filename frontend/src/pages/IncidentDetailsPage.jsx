import { Check, PencilLine } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { HealthBadge, SeverityBadge, StatusBadge } from '../components/Badges.jsx'
import { Button } from '../components/Button.jsx'
import { Card } from '../components/Card.jsx'
import { Field } from '../components/Field.jsx'
import { EditIncidentModal, NoteForm, ResolveModal } from '../components/IncidentForms.jsx'
import { ConfirmDialog } from '../components/Modal.jsx'
import { PastFixes } from '../components/PastFixes.jsx'
import { ErrorState, Loading } from '../components/States.jsx'
import { Timeline } from '../components/Timeline.jsx'
import { useAction } from '../hooks/useAction.js'
import { useAuth } from '../hooks/useAuth.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatDateTime, formatDuration, shortId } from '../utils/format.js'
import { STATUSES } from '../utils/options.js'

export default function IncidentDetailsPage() {
  const { id } = useParams()
  const { user, isAdmin } = useAuth()
  const incidentQuery = useFetch(() => api.incident(id), id)
  const updatesQuery = useFetch(() => api.updates(id), id)
  const [dialog, setDialog] = useState(null) // 'edit' | 'investigate' | 'resolve'
  const [run, busy] = useAction()

  // After any change, fetch both again so the page shows what was saved.
  function refresh() {
    setDialog(null)
    incidentQuery.reload()
    updatesQuery.reload()
  }

  if (incidentQuery.loading) return <Loading label="Loading incident" />
  if (incidentQuery.error) {
    return <ErrorState error={incidentQuery.error} onRetry={incidentQuery.reload} />
  }

  const incident = incidentQuery.data
  const resolved = incident.status === 'Resolved'
  const canWorkOn = isAdmin || incident.assignedTo?._id === user._id

  return (
    <>
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge value={incident.severity} />
          <StatusBadge value={incident.status} />
          <span className="font-mono text-sm text-muted">{shortId(incident._id)}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <h1 className="max-w-3xl min-w-0 text-2xl font-semibold tracking-tight text-balance break-words">
            {incident.title}
          </h1>
          <div className="flex flex-wrap gap-2">
            {isAdmin && !resolved && (
              <Button variant="secondary" onClick={() => setDialog('edit')}>
                <PencilLine className="size-4" />
                Edit
              </Button>
            )}
            {canWorkOn && incident.status === 'Open' && (
              <Button disabled={!incident.assignedTo} onClick={() => setDialog('investigate')}>
                Start investigating
              </Button>
            )}
            {canWorkOn && incident.status === 'Investigating' && (
              <Button onClick={() => setDialog('resolve')}>Resolve incident</Button>
            )}
          </div>
        </div>
        {!resolved && <NextStep incident={incident} isAdmin={isAdmin} canWorkOn={canWorkOn} />}
      </header>

      <StatusSteps current={incident.status} />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card title="What happened">
            <p className="p-5 break-words whitespace-pre-wrap">{incident.description}</p>
          </Card>

          {resolved && (
            <Card title="How it was fixed">
              <dl className="space-y-4 p-5 break-words whitespace-pre-wrap">
                <div>
                  <dt className="font-medium">Root cause</dt>
                  <dd className="mt-1 text-muted">{incident.rootCause}</dd>
                </div>
                <div>
                  <dt className="font-medium">Resolution</dt>
                  <dd className="mt-1 text-muted">{incident.resolutionDetails}</dd>
                </div>
              </dl>
            </Card>
          )}

          <Card title="Timeline">
            {canWorkOn && !resolved && <NoteForm incidentId={id} onDone={refresh} />}
            {updatesQuery.loading && <Loading />}
            {updatesQuery.error && (
              <ErrorState error={updatesQuery.error} onRetry={updatesQuery.reload} />
            )}
            {updatesQuery.data && <Timeline entries={updatesQuery.data} />}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Details">
            <dl className="space-y-4 p-5 text-sm">
              <Detail label="Service">
                <Link
                  to={`/services/${incident.service._id}`}
                  className="mr-2 text-accent underline"
                >
                  {incident.service.name}
                </Link>
                <HealthBadge value={incident.service.healthStatus} />
              </Detail>
              <Detail label="Assigned to">{incident.assignedTo?.name ?? 'Nobody yet'}</Detail>
              <Detail label="Reported by">{incident.createdBy.name}</Detail>
              <Detail label="Reported">{formatDateTime(incident.createdAt)}</Detail>
              <Detail label="Last updated">{formatDateTime(incident.updatedAt)}</Detail>
              {resolved && (
                <>
                  <Detail label="Resolved">{formatDateTime(incident.resolvedAt)}</Detail>
                  <Detail label="Time to resolve">
                    {formatDuration(new Date(incident.resolvedAt) - new Date(incident.createdAt))}
                  </Detail>
                </>
              )}
            </dl>
            {isAdmin && !resolved && (
              <AssignForm key={incident.assignedTo?._id} incident={incident} onDone={refresh} />
            )}
          </Card>
          <PastFixes serviceId={incident.service._id} excludeId={incident._id} />
        </div>
      </div>

      {dialog === 'edit' && (
        <EditIncidentModal incident={incident} onClose={() => setDialog(null)} onDone={refresh} />
      )}
      {dialog === 'resolve' && (
        <ResolveModal incident={incident} onClose={() => setDialog(null)} onDone={refresh} />
      )}
      {dialog === 'investigate' && (
        <ConfirmDialog
          title="Start investigating?"
          confirmLabel="Start investigating"
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={() => run(() => api.changeStatus(id, { status: 'Investigating' }), refresh)}
        >
          The team will see that work has started. This can’t be moved back to Open.
        </ConfirmDialog>
      )}
    </>
  )
}

function NextStep({ incident, isAdmin, canWorkOn }) {
  let message = null
  if (!incident.assignedTo) {
    message = isAdmin
      ? 'Assign an engineer below to start the investigation.'
      : 'Waiting for an admin to assign an engineer.'
  } else if (!canWorkOn) {
    message = `${incident.assignedTo.name} is handling this. You can follow along here.`
  }
  return message && <p className="mt-2 text-muted">{message}</p>
}

function StatusSteps({ current }) {
  const position = STATUSES.indexOf(current)
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Progress">
      {STATUSES.map((status, index) => {
        const reached = index <= position
        return (
          <li
            key={status}
            aria-current={index === position ? 'step' : undefined}
            className={`flex items-center gap-1.5 border-t-3 pt-2 text-sm ${
              reached ? 'border-ink font-medium' : 'border-line text-muted'
            }`}
          >
            {(index < position || current === 'Resolved') && <Check className="size-4 text-good" />}
            {status}
          </li>
        )
      })}
    </ol>
  )
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  )
}

function AssignForm({ incident, onDone }) {
  const engineers = useFetch(api.engineers, 'engineers')
  const current = incident.assignedTo?._id ?? ''
  const [selected, setSelected] = useState(current)
  const [run, busy] = useAction()

  return (
    <form
      className="space-y-3 border-t border-line p-5"
      onSubmit={(event) => {
        event.preventDefault()
        run(() => api.assignIncident(incident._id, selected), onDone)
      }}
    >
      <Field
        as="select"
        label={current ? 'Reassign to' : 'Assign to'}
        value={selected}
        error={engineers.error?.message}
        hint={engineers.data?.length === 0 ? 'No engineers have registered yet.' : undefined}
        onChange={(event) => setSelected(event.target.value)}
      >
        <option value="" disabled>
          Choose an engineer
        </option>
        {(engineers.data ?? []).map(({ _id, name }) => (
          <option key={_id} value={_id}>
            {name}
          </option>
        ))}
      </Field>
      <Button
        type="submit"
        className="w-full"
        variant={current ? 'secondary' : 'primary'}
        disabled={busy || !selected || selected === current}
      >
        {current ? 'Reassign' : 'Assign engineer'}
      </Button>
    </form>
  )
}
