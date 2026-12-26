import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as services from '../controllers/serviceController.js';
import { authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { createServiceBody, updateServiceBody } from '../validators/serviceValidators.js';

export const serviceRoutes = Router();
const adminOnly = authorize(ROLES.ADMIN);

serviceRoutes.get('/', services.list);
serviceRoutes.get('/:id', validate({ params: idParams }), services.getOne);
serviceRoutes.get(
  '/:id/resolved-incidents',
  validate({ params: idParams }),
  services.resolvedIncidents,
);
serviceRoutes.post('/', adminOnly, validate({ body: createServiceBody }), services.create);
serviceRoutes.patch(
  '/:id',
  adminOnly,
  validate({ params: idParams, body: updateServiceBody }),
  services.update,
);
