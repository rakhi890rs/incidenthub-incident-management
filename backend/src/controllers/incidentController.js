import * as incidentService from '../services/incidentService.js';
import { sendSuccess } from '../utils/sendSuccess.js';

export async function list(req, res) {
  sendSuccess(res, { data: await incidentService.listIncidents(req.validated.query, req.user) });
}

export async function getOne(req, res) {
  sendSuccess(res, { data: await incidentService.getIncident(req.validated.params.id) });
}

export async function create(req, res) {
  const incident = await incidentService.createIncident(req.validated.body, req.user);
  sendSuccess(res, { status: 201, message: 'Incident created', data: incident });
}

export async function edit(req, res) {
  const { params, body } = req.validated;
  const incident = await incidentService.editIncident(params.id, body, req.user);
  sendSuccess(res, { message: 'Incident updated', data: incident });
}

export async function assign(req, res) {
  const { params, body } = req.validated;
  const incident = await incidentService.assignIncident(params.id, body.assignedTo, req.user);
  sendSuccess(res, { message: `Assigned to ${incident.assignedTo.name}`, data: incident });
}

export async function changeStatus(req, res) {
  const { params, body } = req.validated;
  const incident = await incidentService.changeStatus(params.id, body, req.user);
  sendSuccess(res, { message: `Incident is now ${incident.status}`, data: incident });
}

export async function listUpdates(req, res) {
  sendSuccess(res, { data: await incidentService.listUpdates(req.validated.params.id) });
}

export async function addNote(req, res) {
  const { params, body } = req.validated;
  const updates = await incidentService.addNote(params.id, body.message, req.user);
  sendSuccess(res, { status: 201, message: 'Note added', data: updates });
}
