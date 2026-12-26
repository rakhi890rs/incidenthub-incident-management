import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { api } from '../api/client.js'
import { useToast } from '../hooks/useToast.js'
import { SEVERITIES } from '../utils/options.js'
import { editIncidentSchema, noteSchema, resolveSchema } from '../utils/schemas.js'
import { Button } from './Button.jsx'
import { Field, FormError } from './Field.jsx'
import { Modal } from './Modal.jsx'

// Shared by the three forms below: validate, send, show the result.
function useIncidentForm({ schema, defaultValues, send, onDone }) {
  const toast = useToast()
  const [serverError, setServerError] = useState('')
  const form = useForm({ resolver: zodResolver(schema), defaultValues })

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError('')
    try {
      const { message } = await send(values)
      toast(message)
      form.reset(defaultValues)
      onDone()
    } catch (error) {
      setServerError(error.message)
    }
  })

  return {
    ...form,
    onSubmit,
    serverError,
    errors: form.formState.errors,
    busy: form.formState.isSubmitting,
  }
}

export function EditIncidentModal({ incident, onClose, onDone }) {
  const { register, errors, busy, serverError, onSubmit } = useIncidentForm({
    schema: editIncidentSchema,
    defaultValues: {
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
    },
    send: (values) => api.editIncident(incident._id, values),
    onDone,
  })

  return (
    <Modal title="Edit incident" onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormError message={serverError} />
        <Field label="Title" error={errors.title?.message} {...register('title')} />
        <Field
          as="select"
          label="Severity"
          error={errors.severity?.message}
          {...register('severity')}
        >
          {SEVERITIES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Field>
        <Field
          as="textarea"
          rows={5}
          label="Description"
          error={errors.description?.message}
          {...register('description')}
        />
        <FormButtons label="Save changes" busy={busy} onClose={onClose} />
      </form>
    </Modal>
  )
}

export function ResolveModal({ incident, onClose, onDone }) {
  const { register, errors, busy, serverError, onSubmit } = useIncidentForm({
    schema: resolveSchema,
    defaultValues: { rootCause: '', resolutionDetails: '' },
    send: (values) => api.changeStatus(incident._id, { status: 'Resolved', ...values }),
    onDone,
  })

  return (
    <Modal title="Resolve incident" onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <p className="text-sm text-muted">
          The next person with this problem will read what you write here. A resolved incident can’t
          be reopened or edited.
        </p>
        <FormError message={serverError} />
        <Field
          as="textarea"
          rows={3}
          label="Root cause"
          hint="Why did it happen?"
          error={errors.rootCause?.message}
          {...register('rootCause')}
        />
        <Field
          as="textarea"
          rows={3}
          label="Resolution details"
          hint="What did you change to fix it?"
          error={errors.resolutionDetails?.message}
          {...register('resolutionDetails')}
        />
        <FormButtons label="Resolve incident" busy={busy} onClose={onClose} />
      </form>
    </Modal>
  )
}

export function NoteForm({ incidentId, onDone }) {
  const { register, errors, busy, serverError, onSubmit } = useIncidentForm({
    schema: noteSchema,
    defaultValues: { message: '' },
    send: ({ message }) => api.addNote(incidentId, message),
    onDone,
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3 border-b border-line p-5">
      <FormError message={serverError} />
      <Field
        as="textarea"
        rows={2}
        label="Add an investigation note"
        placeholder="What did you check, and what did you find?"
        error={errors.message?.message}
        {...register('message')}
      />
      <Button type="submit" variant="secondary" busy={busy}>
        Add note
      </Button>
    </form>
  )
}

function FormButtons({ label, busy, onClose }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button variant="secondary" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" busy={busy}>
        {label}
      </Button>
    </div>
  )
}
