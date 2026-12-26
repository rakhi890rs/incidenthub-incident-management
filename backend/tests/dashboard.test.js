import { expect, it } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { assign, createService, createTeam, reportIncident } from './helpers.js';

const HOUR = 60 * 60 * 1000;

it('returns zeros and no average when there is no data', async () => {
  const { asha } = await createTeam();
  const { body } = await asha.agent.get('/api/dashboard').expect(200);
  expect(body.data.incidents.total).toBe(0);
  expect(body.data.averageResolutionMs).toBeNull();
  expect(body.data.topServices).toEqual([]);
});

it('calculates its numbers from the database', async () => {
  const { admin, asha } = await createTeam();
  const payments = await createService(admin);
  const auth = await createService(admin, 'Auth Service');
  await admin.agent.patch(`/api/services/${auth._id}`).send({ healthStatus: 'Down' }).expect(200);

  const open = await reportIncident(asha, payments);
  await assign(admin, open, asha).expect(200);
  await reportIncident(asha, auth, { severity: 'SEV3' });

  // Two resolved incidents that took 1 and 3 hours, so the average is 2.
  const createdAt = new Date('2026-01-01T00:00:00Z');
  const resolved = (hours) => ({
    title: 'Old incident',
    description: 'Already fixed',
    service: payments._id,
    severity: 'SEV1',
    status: 'Resolved',
    createdBy: asha.id,
    rootCause: 'x',
    resolutionDetails: 'y',
    createdAt,
    updatedAt: createdAt,
    resolvedAt: new Date(createdAt.getTime() + hours * HOUR),
  });
  await Incident.insertMany([resolved(1), resolved(3)], { timestamps: false });

  const { body } = await asha.agent.get('/api/dashboard').expect(200);
  expect(body.data).toMatchObject({
    services: { total: 2, byHealth: { Healthy: 1, Degraded: 0, Down: 1 } },
    incidents: {
      total: 4,
      byStatus: { Open: 2, Investigating: 0, Resolved: 2 },
      activeBySeverity: { SEV1: 1, SEV2: 0, SEV3: 1 },
      activeCritical: 1,
      assignedToMe: 1,
    },
    averageResolutionMs: 2 * HOUR,
    topServices: [
      { name: 'Payments API', count: 3 },
      { name: 'Auth Service', count: 1 },
    ],
  });
  expect(body.data.recentIncidents[0].title).toBe('Payments are failing');
});
