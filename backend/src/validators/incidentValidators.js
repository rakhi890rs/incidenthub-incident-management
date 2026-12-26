import { z } from 'zod';
import { SEVERITIES, STATUS } from '../config/constants.js';
import { notEmpty, objectId, oneOf, text } from './common.js';

const statuses = Object.values(STATUS);

export const createIncidentBody = z.object({
  title: text('Title', 5, 120),
  description: text('Description', 10, 3000),
  service: z.string({ error: 'Service is required' }).pipe(objectId),
  severity: oneOf(SEVERITIES, 'Severity'),
});

export const updateIncidentBody = z
  .object({
    title: text('Title', 5, 120).optional(),
    description: text('Description', 10, 3000).optional(),
    severity: oneOf(SEVERITIES, 'Severity').optional(),
  })
  .refine(...notEmpty);

export const assignBody = z.object({
  assignedTo: z.string({ error: 'Choose an engineer' }).pipe(objectId),
});

export const statusBody = z.object({
  status: oneOf(statuses, 'Status'),
  rootCause: z.string().trim().max(2000, 'Root cause must be at most 2000 characters').optional(),
  resolutionDetails: z
    .string()
    .trim()
    .max(2000, 'Resolution details must be at most 2000 characters')
    .optional(),
});

export const noteBody = z.object({ message: text('Note', 3, 2000) });

export const listIncidentsQuery = z.object({
  search: z.string().trim().max(120).optional(),
  status: oneOf(statuses, 'Status').optional(),
  severity: oneOf(SEVERITIES, 'Severity').optional(),
  service: objectId.optional(),
  assignedTo: z.literal('me', { error: 'assignedTo only supports "me"' }).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
