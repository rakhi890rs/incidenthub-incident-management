import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import * as incidents from '../controllers/incidentController.js';
import { authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import {
  assignBody,
  createIncidentBody,
  listIncidentsQuery,
  noteBody,
  statusBody,
  updateIncidentBody,
} from '../validators/incidentValidators.js';

export const incidentRoutes = Router();
const adminOnly = authorize(ROLES.ADMIN);

incidentRoutes.get('/', validate({ query: listIncidentsQuery }), incidents.list);
incidentRoutes.post('/', validate({ body: createIncidentBody }), incidents.create);
incidentRoutes.get('/:id', validate({ params: idParams }), incidents.getOne);
incidentRoutes.patch(
  '/:id',
  adminOnly,
  validate({ params: idParams, body: updateIncidentBody }),
  incidents.edit,
);
incidentRoutes.patch(
  '/:id/assign',
  adminOnly,
  validate({ params: idParams, body: assignBody }),
  incidents.assign,
);

// Whether this engineer is the assignee is checked in incidentService, because
// that needs the incident itself.
incidentRoutes.patch(
  '/:id/status',
  validate({ params: idParams, body: statusBody }),
  incidents.changeStatus,
);
incidentRoutes.get('/:id/updates', validate({ params: idParams }), incidents.listUpdates);
incidentRoutes.post(
  '/:id/updates',
  validate({ params: idParams, body: noteBody }),
  incidents.addNote,
);
