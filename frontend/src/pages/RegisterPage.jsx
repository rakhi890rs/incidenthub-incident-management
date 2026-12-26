import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Field, FormError } from '../components/Field.jsx'
import { useAuth } from '../hooks/useAuth.js'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { registerSchema } from '../utils/schemas.js'

export default function RegisterPage() {
  const { register: createAccount } = useAuth()
  const { state } = useLocation()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })

  const submit = ({ name, email, password }) => {
    setServerError('')
    return createAccount({ name, email, password }).catch((error) => setServerError(error.message))
  }

  const field = (name) => ({ error: errors[name]?.message, ...register(name) })

  return (
    <AuthLayout
      title="Create an account"
      description="New accounts join as engineers."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={state} className="text-accent underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <FormError message={serverError} />
        <Field label="Name" autoComplete="name" {...field('name')} />
        <Field label="Email" type="email" autoComplete="email" {...field('email')} />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          {...field('password')}
        />
        <Field
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          {...field('confirmPassword')}
        />
        <Button type="submit" busy={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
