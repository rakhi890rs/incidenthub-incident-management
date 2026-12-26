import * as serviceService from '../services/serviceService.js';
import { sendSuccess } from '../utils/sendSuccess.js';

export async function list(req, res) {
  sendSuccess(res, { data: await serviceService.listServices() });
}

export async function getOne(req, res) {
  sendSuccess(res, { data: await serviceService.getService(req.validated.params.id) });
}

export async function create(req, res) {
  const service = await serviceService.createService(req.validated.body);
  sendSuccess(res, { status: 201, message: 'Service created', data: service });
}

export async function update(req, res) {
  const { params, body } = req.validated;
  const service = await serviceService.updateService(params.id, body);
  sendSuccess(res, { message: 'Service updated', data: service });
}

export async function resolvedIncidents(req, res) {
  const incidents = await serviceService.listResolvedIncidents(req.validated.params.id);
  sendSuccess(res, { data: incidents });
}
