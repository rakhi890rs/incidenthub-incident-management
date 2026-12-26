import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../config/constants.js';
import * as auth from '../controllers/authController.js';
import * as dashboard from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { oneOf } from '../validators/common.js';
import { authRoutes } from './authRoutes.js';
import { incidentRoutes } from './incidentRoutes.js';
import { serviceRoutes } from './serviceRoutes.js';

export const apiRoutes = Router();

apiRoutes.use('/auth', authRoutes);

// Everything registered below this line needs a logged-in user.
apiRoutes.use(authenticate);

apiRoutes.use('/services', serviceRoutes);
apiRoutes.use('/incidents', incidentRoutes);
apiRoutes.get('/dashboard', dashboard.show);
apiRoutes.get(
  '/users',
  authorize(ROLES.ADMIN),
  validate({ query: z.object({ role: oneOf(Object.values(ROLES), 'Role').optional() }) }),
  auth.listUsers,
);
