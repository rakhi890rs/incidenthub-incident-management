import { z } from 'zod'

// These give quick feedback while typing. The backend has its own copy of the
// rules, because requests can be sent without using this app at all.
const text = (label, min, max) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`)

const email = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .pipe(z.email('Enter a valid email address'))

export const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required') })

export const registerSchema = z
  .object({
    name: text('Name', 2, 60),
    email,
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters'),
    confirmPassword: z.string(),
  })
  .refine((form) => form.password === form.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match',
  })

export const serviceSchema = z.object({
  name: text('Name', 2, 80),
  description: text('Description', 5, 500),
  healthStatus: z.string(),
})

export const editIncidentSchema = z.object({
  title: text('Title', 5, 120),
  description: text('Description', 10, 3000),
  severity: z.string().min(1, 'Choose a severity'),
})

export const newIncidentSchema = editIncidentSchema.extend({
  service: z.string().min(1, 'Choose the affected service'),
})

export const resolveSchema = z.object({
  rootCause: text('Root cause', 1, 2000),
  resolutionDetails: text('Resolution', 1, 2000),
})

export const noteSchema = z.object({ message: text('Note', 3, 2000) })
