import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { Button, ButtonLink } from '../components/Button.jsx'
import { Card, PageHeader } from '../components/Card.jsx'
import { Field, FormError } from '../components/Field.jsx'
import { PastFixes } from '../components/PastFixes.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useFetch } from '../hooks/useFetch.js'
import { useToast } from '../hooks/useToast.js'
import { SEVERITIES } from '../utils/options.js'
import { newIncidentSchema } from '../utils/schemas.js'

export default function NewIncidentPage() {
  const { isAdmin } = useAuth()
  const { data: services, error, loading, reload } = useFetch(api.services, 'services')

  return (
    <>
      <PageHeader
        title="Report an incident"
        description="Say what is broken and how bad it is. An admin will assign an engineer."
      />
      {loading && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {services?.length === 0 && (
        <Card>
          <EmptyState
            title={isAdmin ? 'Add a service first' : 'No services to choose from yet'}
            action={isAdmin && <ButtonLink to="/manage/services">Manage services</ButtonLink>}
          >
            Every incident belongs to a service, and there are none yet.
            {!isAdmin && ' Ask an admin to add one.'}
          </EmptyState>
        </Card>
      )}
      {services?.length > 0 && <IncidentForm services={services} />}
    </>
  )
}

function IncidentForm({ services }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const [serverError, setServerError] = useState('')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(newIncidentSchema),
    defaultValues: {
      title: '',
      description: '',
      severity: '',
      service: services.some((s) => s._id === params.get('service')) ? params.get('service') : '',
    },
  })
  const [service, severity] = useWatch({ control, name: ['service', 'severity'] })

  async function submit(values) {
    setServerError('')
    try {
      const { message, data } = await api.createIncident(values)
      toast(message)
      navigate(`/incidents/${data._id}`, { replace: true })
    } catch (error) {
      setServerError(error.message)
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card className="p-5">
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
          <FormError message={serverError} />
          <Field
            label="Title"
            placeholder="Card payments failing at checkout"
            error={errors.title?.message}
            {...register('title')}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              as="select"
              label="Affected service"
              error={errors.service?.message}
              {...register('service')}
            >
              <option value="">Choose a service</option>
              {services.map(({ _id, name }) => (
                <option key={_id} value={_id}>
                  {name}
                </option>
              ))}
            </Field>
            <Field
              as="select"
              label="Severity"
              error={errors.severity?.message}
              hint={SEVERITIES.find((option) => option.value === severity)?.hint}
              {...register('severity')}
            >
              <option value="">Choose a severity</option>
              {SEVERITIES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Field>
          </div>
          <Field
            as="textarea"
            rows={6}
            label="Description"
            placeholder="What are users seeing, when did it start, and what changed recently?"
            error={errors.description?.message}
            {...register('description')}
          />
          <div className="flex justify-end gap-2">
            <ButtonLink to="/incidents" variant="secondary">
              Cancel
            </ButtonLink>
            <Button type="submit" busy={isSubmitting}>
              Report incident
            </Button>
          </div>
        </form>
      </Card>
      {service && <PastFixes serviceId={service} title="Has this happened before?" />}
    </div>
  )
}
