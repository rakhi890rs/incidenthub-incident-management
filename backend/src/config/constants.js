export const ROLES = { ADMIN: 'Admin', ENGINEER: 'Engineer' };

export const HEALTH_STATUSES = ['Healthy', 'Degraded', 'Down'];

export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3'];

export const STATUS = {
  OPEN: 'Open',
  INVESTIGATING: 'Investigating',
  RESOLVED: 'Resolved',
};

// The whole workflow in one place: each status maps to the only status it may
// move to. Resolved has no next step, so a resolved incident is final.
export const NEXT_STATUS = {
  [STATUS.OPEN]: STATUS.INVESTIGATING,
  [STATUS.INVESTIGATING]: STATUS.RESOLVED,
  [STATUS.RESOLVED]: null,
};

export const UPDATE_TYPES = {
  CREATED: 'incident_created',
  EDITED: 'incident_edited',
  ASSIGNED: 'incident_assigned',
  STATUS_CHANGED: 'status_changed',
  NOTE: 'note_added',
  ROOT_CAUSE: 'root_cause_recorded',
  RESOLVED: 'incident_resolved',
};
