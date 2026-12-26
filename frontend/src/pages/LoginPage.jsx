import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Field, FormError } from '../components/Field.jsx'
import { useAuth } from '../hooks/useAuth.js'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { loginSchema } from '../utils/schemas.js'

export default function LoginPage() {
  const { login } = useAuth()
  const { state } = useLocation()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  // On success the user is set, and the GuestOnly guard leaves this page.
  const submit = (values) => {
    setServerError('')
    return login(values).catch((error) => setServerError(error.message))
  }

  return (
    <AuthLayout
      title="Log in"
      description="Use your work account."
      footer={
        <>
          New here?{' '}
          <Link to="/register" state={state} className="text-accent underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
        <FormError message={serverError} />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" busy={isSubmitting} className="w-full">
          Log in
        </Button>
      </form>
    </AuthLayout>
  )
}
