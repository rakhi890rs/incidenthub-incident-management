import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { api } from '../api/client.js'
import { useToast } from '../hooks/useToast.js'
import { HEALTH_STATUSES } from '../utils/options.js'
import { serviceSchema } from '../utils/schemas.js'
import { Button } from './Button.jsx'
import { Field, FormError } from './Field.jsx'
import { Modal } from './Modal.jsx'

// Used for both creating (no service passed) and editing.
export function ServiceFormModal({ service, onClose, onSaved }) {
  const toast = useToast()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: service?.name ?? '',
      description: service?.description ?? '',
      healthStatus: service?.healthStatus ?? 'Healthy',
    },
  })

  async function save(values) {
    setServerError('')
    try {
      const { message } = service
        ? await api.updateService(service._id, values)
        : await api.createService(values)
      toast(message)
      onSaved()
      onClose()
    } catch (error) {
      setServerError(error.message)
    }
  }

  return (
    <Modal title={service ? 'Edit service' : 'Add a service'} onClose={onClose}>
      <form onSubmit={handleSubmit(save)} noValidate className="space-y-4">
        <FormError message={serverError} />
        <Field
          label="Name"
          placeholder="Payments API"
          error={errors.name?.message}
          {...register('name')}
        />
        <Field
          as="textarea"
          rows={3}
          label="Description"
          placeholder="What it does and who depends on it"
          error={errors.description?.message}
          {...register('description')}
        />
        <Field as="select" label="Current health" {...register('healthStatus')}>
          {HEALTH_STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={isSubmitting}>
            {service ? 'Save changes' : 'Add service'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
