import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { IncidentUpdate } from '../src/models/IncidentUpdate.js';
import { assign, createService, createTeam, FIX, reportIncident, setStatus } from './helpers.js';

let admin, asha, ravi, service;
beforeEach(async () => {
  ({ admin, asha, ravi } = await createTeam());
  service = await createService(admin);
});

async function assignedIncident() {
  const incident = await reportIncident(asha, service);
  await assign(admin, incident, asha).expect(200);
  return incident;
}

async function resolvedIncident() {
  const incident = await assignedIncident();
  await setStatus(asha, incident, { status: 'Investigating' }).expect(200);
  await setStatus(asha, incident, { status: 'Resolved', ...FIX }).expect(200);
  return incident;
}

const timeline = async (incident) =>
  (await asha.agent.get(`/api/incidents/${incident._id}/updates`).expect(200)).body.data;

describe('reporting', () => {
  it('lets an engineer report an incident, which starts Open and unassigned', async () => {
    const incident = await reportIncident(asha, service);
    expect(incident).toMatchObject({
      status: 'Open',
      assignedTo: null,
      createdBy: { name: 'Asha' },
      service: { name: 'Payments API' },
    });
  });

  it('ignores protected fields sent by the client', async () => {
    const incident = await reportIncident(asha, service, {
      status: 'Resolved',
      assignedTo: asha.id,
      createdBy: ravi.id,
    });
    expect(incident).toMatchObject({
      status: 'Open',
      assignedTo: null,
      createdBy: { name: 'Asha' },
    });
  });

  it('rejects an unknown service and invalid input', async () => {
    const body = { title: 'Broken page', description: 'It does not load', severity: 'SEV2' };
    const send = (extra) => asha.agent.post('/api/incidents').send({ ...body, ...extra });
    await send({ service: '507f1f77bcf86cd799439011' }).expect(404);
    await send({ service: service._id, severity: 'SEV9' }).expect(400);
    await send({}).expect(400);
  });
});

describe('assignment', () => {
  it('lets an admin assign and reassign', async () => {
    const incident = await reportIncident(asha, service);
    const res = await assign(admin, incident, asha).expect(200);
    expect(res.body.data.assignedTo.name).toBe('Asha');
    await assign(admin, incident, ravi).expect(200);
    await assign(admin, incident, ravi).expect(409);
  });

  it('stops an engineer assigning, even to themselves', async () => {
    const incident = await reportIncident(asha, service);
    await assign(asha, incident, asha).expect(403);
  });

  it('only accepts engineers as assignees', async () => {
    const incident = await reportIncident(asha, service);
    await assign(admin, incident, admin).expect(400);
  });
});

describe('status workflow', () => {
  it('needs an assignee before investigation', async () => {
    const incident = await reportIncident(asha, service);
    const res = await setStatus(admin, incident, { status: 'Investigating' }).expect(409);
    expect(res.body.message).toBe('An engineer must be assigned before investigation');
  });

  it('rejects Open → Resolved', async () => {
    const incident = await assignedIncident();
    const res = await setStatus(asha, incident, { status: 'Resolved', ...FIX }).expect(409);
    expect(res.body.message).toContain('from Open to Resolved');
  });

  it('needs both a root cause and resolution details to resolve', async () => {
    const incident = await assignedIncident();
    await setStatus(asha, incident, { status: 'Investigating' }).expect(200);

    const { rootCause, resolutionDetails } = FIX;
    await setStatus(asha, incident, { status: 'Resolved', resolutionDetails }).expect(400);
    await setStatus(asha, incident, { status: 'Resolved', rootCause }).expect(400);
    await setStatus(asha, incident, { status: 'Resolved', ...FIX, rootCause: '   ' }).expect(400);

    const saved = await Incident.findById(incident._id);
    expect(saved.status).toBe('Investigating');
  });

  it('lets the assigned engineer take an incident to Resolved', async () => {
    const incident = await resolvedIncident();
    const saved = await Incident.findById(incident._id);
    expect(saved).toMatchObject({ status: 'Resolved', ...FIX });
    expect(saved.resolvedAt).toBeInstanceOf(Date);
  });

  it("stops an engineer changing another engineer's incident", async () => {
    const incident = await assignedIncident();
    await setStatus(ravi, incident, { status: 'Investigating' }).expect(403);
    await ravi.agent
      .post(`/api/incidents/${incident._id}/updates`)
      .send({ message: 'Let me help' })
      .expect(403);
  });

  it('makes a resolved incident read-only, even for an admin', async () => {
    const incident = await resolvedIncident();
    const url = `/api/incidents/${incident._id}`;
    for (const status of ['Open', 'Investigating', 'Resolved']) {
      await setStatus(admin, incident, { status, ...FIX }).expect(409);
    }
    await assign(admin, incident, ravi).expect(409);
    await admin.agent.patch(url).send({ severity: 'SEV3' }).expect(409);
    await admin.agent.post(`${url}/updates`).send({ message: 'One more thing' }).expect(409);
  });

  it('accepts only one of two identical moves sent at the same time', async () => {
    const incident = await assignedIncident();
    const move = () => setStatus(asha, incident, { status: 'Investigating' });
    const results = await Promise.all([move(), move()]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);

    const moves = (await timeline(incident)).filter((entry) => entry.type === 'status_changed');
    expect(moves).toHaveLength(1);
  });
});

describe('timeline', () => {
  it('records every action in order, with who did it', async () => {
    const incident = await assignedIncident();
    const url = `/api/incidents/${incident._id}`;
    await admin.agent.patch(url).send({ severity: 'SEV2' }).expect(200);
    await setStatus(asha, incident, { status: 'Investigating' }).expect(200);
    await asha.agent.post(`${url}/updates`).send({ message: 'Checking the logs' }).expect(201);
    await setStatus(asha, incident, { status: 'Resolved', ...FIX }).expect(200);

    const entries = await timeline(incident);
    expect(entries.map((e) => [e.type, e.performedBy.name])).toEqual([
      ['incident_created', 'Asha'],
      ['incident_assigned', 'Admin'],
      ['incident_edited', 'Admin'],
      ['status_changed', 'Asha'],
      ['note_added', 'Asha'],
      ['root_cause_recorded', 'Asha'],
      ['incident_resolved', 'Asha'],
    ]);
    expect(entries.at(-1)).toMatchObject({
      previousStatus: 'Investigating',
      newStatus: 'Resolved',
    });
  });

  it('cannot be edited or deleted', async () => {
    const incident = await reportIncident(asha, service);
    const [entry] = await timeline(incident);
    const url = `/api/incidents/${incident._id}/updates/${entry._id}`;
    await admin.agent.patch(url).send({ message: 'Changed' }).expect(404);
    await admin.agent.delete(url).expect(404);

    const byId = { _id: entry._id };
    await expect(IncidentUpdate.updateOne(byId, { message: 'x' })).rejects.toThrow('cannot be');
    await expect(IncidentUpdate.deleteOne(byId)).rejects.toThrow('cannot be');
  });

  it('undoes the incident change if the timeline entry cannot be saved', async () => {
    const incident = await assignedIncident();
    const spy = vi
      .spyOn(IncidentUpdate, 'insertMany')
      .mockRejectedValueOnce(new Error('disk full'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await setStatus(asha, incident, { status: 'Investigating' }).expect(500);
    expect(res.body.message).not.toContain('disk full');
    expect((await Incident.findById(incident._id)).status).toBe('Open');

    spy.mockRestore();
    log.mockRestore();
  });
});

describe('finding incidents', () => {
  it('filters, searches and paginates', async () => {
    const auth = await createService(admin, 'Auth Service');
    await reportIncident(asha, service, { title: 'Checkout error (502)' });
    await reportIncident(asha, auth, { title: 'Login is slow', severity: 'SEV3' });
    const mine = await reportIncident(ravi, auth, { title: 'Login loop', severity: 'SEV2' });
    await assign(admin, mine, asha).expect(200);

    const titles = async (query) => {
      const res = await asha.agent.get('/api/incidents').query(query).expect(200);
      return res.body.data.items.map((item) => item.title);
    };
    expect(await titles({ severity: 'SEV3' })).toEqual(['Login is slow']);
    expect(await titles({ service: auth._id })).toEqual(['Login loop', 'Login is slow']);
    expect(await titles({ search: 'LOGIN', severity: 'SEV2' })).toEqual(['Login loop']);
    expect(await titles({ search: '(502)' })).toEqual(['Checkout error (502)']);
    expect(await titles({ search: '.*' })).toEqual([]);
    expect(await titles({ assignedTo: 'me' })).toEqual(['Login loop']);
    expect(await titles({ status: 'Resolved' })).toEqual([]);

    const res = await asha.agent.get('/api/incidents?limit=2&page=2').expect(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.pagination).toEqual({ page: 2, limit: 2, total: 3, pages: 2 });
  });

  it('lists past fixes for a service', async () => {
    await resolvedIncident();
    await reportIncident(asha, service, { title: 'Still open' });
    const res = await ravi.agent.get(`/api/services/${service._id}/resolved-incidents`).expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ title: 'Payments are failing', ...FIX });
  });
});
