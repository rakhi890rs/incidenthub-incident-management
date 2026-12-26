import { beforeEach, describe, expect, it } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { IncidentUpdate } from '../src/models/IncidentUpdate.js';
import { assign, createService, createTeam, FIX, setStatus } from './helpers.js';

let team, service;
beforeEach(async () => {
  team = await createTeam();
  service = await createService(team.admin);
});

const report = () => ({
  title: 'Exports are failing',
  description: 'Every export stops halfway with an error',
  service: service._id,
  severity: 'SEV2',
});

describe.each(['admin', 'asha'])('creating an incident as %s', (who) => {
  it('saves it, records the creator and shows it everywhere', async () => {
    const { agent, id } = team[who];
    const res = await agent.post('/api/incidents').send(report()).expect(201);
    expect(res.body.message).toBe('Incident created');

    const saved = await Incident.findById(res.body.data._id);
    expect(saved).toMatchObject({ title: 'Exports are failing', status: 'Open', assignedTo: null });
    expect(String(saved.createdBy)).toBe(id);

    const entries = await IncidentUpdate.find({ incident: saved._id });
    expect(entries.map((e) => [e.type, String(e.performedBy)])).toEqual([['incident_created', id]]);

    const list = await agent.get('/api/incidents').expect(200);
    expect(list.body.data.items[0]._id).toBe(String(saved._id));
    const dashboard = await agent.get('/api/dashboard').expect(200);
    expect(dashboard.body.data.incidents.byStatus.Open).toBe(1);
    expect(dashboard.body.data.recentIncidents[0]._id).toBe(String(saved._id));
  });

  it.each([
    ['no title', { title: '   ' }, 'title', 'Title is required'],
    ['no description', { description: undefined }, 'description', 'Description is required'],
    ['a bad service id', { service: 'abc' }, 'service', 'Invalid id'],
    ['an unknown severity', { severity: 'SEV4' }, 'severity', 'Severity must be one of'],
  ])('rejects %s with a clear message and saves nothing', async (_, change, field, message) => {
    const body = { ...report(), ...change };
    const res = await team[who].agent.post('/api/incidents').send(body).expect(400);
    expect(res.body.errors[0].field).toBe(field);
    expect(res.body.errors[0].message).toContain(message);
    expect(await Incident.countDocuments()).toBe(0);
    expect(await IncidentUpdate.countDocuments()).toBe(0);
  });
});

it('completes Create → Assign → Investigate → Resolve', async () => {
  const { admin, asha } = team;
  const { body } = await asha.agent.post('/api/incidents').send(report()).expect(201);
  const incident = body.data;

  await assign(admin, incident, { id: 'not-an-id' }).expect(400);
  await assign(admin, incident, asha).expect(200);
  await setStatus(asha, incident, { status: 'Investigating' }).expect(200);
  await setStatus(asha, incident, { status: 'Resolved', ...FIX }).expect(200);

  const { body: dashboard } = await admin.agent.get('/api/dashboard').expect(200);
  expect(dashboard.data.incidents.byStatus).toEqual({ Open: 0, Investigating: 0, Resolved: 1 });
  expect(await IncidentUpdate.countDocuments({ incident: incident._id })).toBe(5);
});
