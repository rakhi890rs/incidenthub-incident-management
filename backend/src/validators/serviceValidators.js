import { z } from 'zod';
import { HEALTH_STATUSES } from '../config/constants.js';
import { notEmpty, oneOf, text } from './common.js';

export const createServiceBody = z.object({
  name: text('Name', 2, 80),
  description: text('Description', 5, 500),
  healthStatus: oneOf(HEALTH_STATUSES, 'Health status').default('Healthy'),
});

export const updateServiceBody = z
  .object({
    name: text('Name', 2, 80).optional(),
    description: text('Description', 5, 500).optional(),
    healthStatus: oneOf(HEALTH_STATUSES, 'Health status').optional(),
  })
  .refine(...notEmpty);
