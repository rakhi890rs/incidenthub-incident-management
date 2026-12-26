import { z } from 'zod';

export const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');

export const idParams = z.object({ id: objectId });

export const text = (label, min, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

export const oneOf = (values, label) =>
  z.enum(values, { error: `${label} must be one of: ${values.join(', ')}` });

export const notEmpty = [
  (body) => Object.values(body).some((value) => value !== undefined),
  { error: 'Send at least one field to update' },
];
