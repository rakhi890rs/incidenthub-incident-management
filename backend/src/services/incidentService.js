import mongoose from 'mongoose';
import { NEXT_STATUS, ROLES, STATUS, UPDATE_TYPES } from '../config/constants.js';
import { Incident } from '../models/Incident.js';
import { IncidentUpdate } from '../models/IncidentUpdate.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

// ---------- Helpers ----------

const withPeopleAndService = (query) =>
  query
    .populate('service', 'name healthStatus')
    .populate('assignedTo', 'name email')
    .populate('createdBy', 'name');

// Every write below follows the same steps inside one transaction: load the
// incident, check the rules, save it, then add timeline entries. If any step
// fails, MongoDB undoes all of them. If two people change the same incident at
// once, MongoDB re-runs one of them, so the rules are checked on fresh data.
async function changeIncident(id, user, change) {
  await mongoose.connection.transaction(async (session) => {
    const incident = await Incident.findById(id).session(session);
    if (!incident) throw new AppError(404, 'Incident not found');

    const entries = await change(incident, session);

    await incident.save({ session });
    await addToTimeline(incident._id, user, entries, session);
  });
  return getIncident(id);
}

function addToTimeline(incidentId, user, entries, session) {
  const documents = entries.map((entry) => ({
    ...entry,
    incident: incidentId,
    performedBy: user._id,
  }));
  return IncidentUpdate.insertMany(documents, { session });
}

function assertCanWorkOn(incident, user) {
  const isAssignee = incident.assignedTo?.equals(user._id);
  if (user.role !== ROLES.ADMIN && !isAssignee) {
    throw new AppError(403, 'Only an admin or the assigned engineer can do this');
  }
}

function assertNotResolved(incident) {
  if (incident.status === STATUS.RESOLVED) {
    throw new AppError(409, 'This incident is resolved and can no longer be changed');
  }
}

// Without this, characters such as "(" or ".*" would act as a search pattern.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- Reading ----------

export async function listIncidents(filters, user) {
  const { search, status, severity, service, assignedTo, page, limit } = filters;

  const query = {};
  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (service) query.service = service;
  if (assignedTo === 'me') query.assignedTo = user._id;
  if (search) query.title = { $regex: escapeRegex(search), $options: 'i' };

  const [items, total] = await Promise.all([
    withPeopleAndService(Incident.find(query))
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Incident.countDocuments(query),
  ]);

  return {
    items,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getIncident(id) {
  const incident = await withPeopleAndService(Incident.findById(id)).lean();
  if (!incident) throw new AppError(404, 'Incident not found');
  return incident;
}

export async function listUpdates(id) {
  if (!(await Incident.exists({ _id: id }))) throw new AppError(404, 'Incident not found');
  return IncidentUpdate.find({ incident: id })
    .sort({ createdAt: 1, _id: 1 })
    .populate('performedBy', 'name role')
    .lean();
}

// ---------- Writing ----------

export async function createIncident(data, user) {
  if (!(await Service.exists({ _id: data.service }))) {
    throw new AppError(404, 'The selected service does not exist');
  }

  let id;
  await mongoose.connection.transaction(async (session) => {
    const [incident] = await Incident.create(
      [{ ...data, status: STATUS.OPEN, createdBy: user._id }],
      { session },
    );
    id = incident._id;
    const entry = {
      type: UPDATE_TYPES.CREATED,
      message: `Reported as ${incident.severity}`,
      newStatus: STATUS.OPEN,
    };
    await addToTimeline(id, user, [entry], session);
  });
  return getIncident(id);
}

export function editIncident(id, changes, user) {
  return changeIncident(id, user, (incident) => {
    assertNotResolved(incident);

    const oldSeverity = incident.severity;
    incident.set(changes);
    const changed = ['title', 'description', 'severity'].filter((f) => incident.isModified(f));
    if (changed.length === 0) return [];

    const labels = changed.map((field) =>
      field === 'severity' ? `severity (${oldSeverity} → ${incident.severity})` : field,
    );
    return [{ type: UPDATE_TYPES.EDITED, message: `Changed ${labels.join(', ')}` }];
  });
}

export function assignIncident(id, engineerId, user) {
  return changeIncident(id, user, async (incident, session) => {
    assertNotResolved(incident);

    const engineer = await User.findById(engineerId).session(session);
    if (!engineer || engineer.role !== ROLES.ENGINEER) {
      throw new AppError(400, 'Incidents can only be assigned to an engineer');
    }
    if (incident.assignedTo?.equals(engineer._id)) {
      throw new AppError(409, `This incident is already assigned to ${engineer.name}`);
    }

    const verb = incident.assignedTo ? 'Reassigned' : 'Assigned';
    incident.assignedTo = engineer._id;
    return [{ type: UPDATE_TYPES.ASSIGNED, message: `${verb} to ${engineer.name}` }];
  });
}

export function changeStatus(id, { status, rootCause, resolutionDetails }, user) {
  return changeIncident(id, user, (incident) => {
    assertCanWorkOn(incident, user);

    const previousStatus = incident.status;
    if (NEXT_STATUS[previousStatus] !== status) {
      throw new AppError(409, `An incident cannot move from ${previousStatus} to ${status}`);
    }
    const move = { previousStatus, newStatus: status };

    if (status === STATUS.INVESTIGATING) {
      if (!incident.assignedTo) {
        throw new AppError(409, 'An engineer must be assigned before investigation');
      }
      incident.status = status;
      return [{ type: UPDATE_TYPES.STATUS_CHANGED, message: 'Investigation started', ...move }];
    }

    // The only other allowed move is to Resolved.
    if (!rootCause || !resolutionDetails) {
      throw new AppError(400, 'Root cause and resolution details are required to resolve');
    }
    incident.set({ status, rootCause, resolutionDetails, resolvedAt: new Date() });
    return [
      { type: UPDATE_TYPES.ROOT_CAUSE, message: rootCause },
      { type: UPDATE_TYPES.RESOLVED, message: resolutionDetails, ...move },
    ];
  });
}

export async function addNote(id, message, user) {
  await changeIncident(id, user, (incident) => {
    assertCanWorkOn(incident, user);
    assertNotResolved(incident);
    // Marks the incident as recently updated. It also makes this write conflict
    // with a resolve happening at the same moment, so no note slips in after it.
    incident.updatedAt = new Date();
    return [{ type: UPDATE_TYPES.NOTE, message }];
  });
  return listUpdates(id);
}
