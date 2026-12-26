import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { IncidentUpdate } from '../src/models/IncidentUpdate.js';
import { Service } from '../src/models/Service.js';
import { User } from '../src/models/User.js';
import { seed } from '../src/seed/index.js';
import { app } from './helpers.js';

const settings = {
  ADMIN_NAME: 'Demo Admin',
  ADMIN_EMAIL: 'admin@test.dev',
  ADMIN_PASSWORD: 'admin-password-1',
  DEMO_PASSWORD: 'demo-password-1',
};
const runSeed = () => seed({ demo: true, settings });
const countAll = () =>
  Promise.all([User, Service, Incident, IncidentUpdate].map((model) => model.countDocuments()));

beforeEach(() => vi.spyOn(console, 'log').mockImplementation(() => {}));

describe('sample data', () => {
  it('covers both roles and every severity, status and health', async () => {
    await runSeed();
    expect(await countAll()).toEqual([4, 5, 10, expect.any(Number)]);
    expect(await User.countDocuments({ role: 'Engineer' })).toBe(3);
    expect((await Incident.distinct('severity')).sort()).toEqual(['SEV1', 'SEV2', 'SEV3']);
    expect((await Incident.distinct('status')).sort()).toEqual([
      'Investigating',
      'Open',
      'Resolved',
    ]);
    expect((await Service.distinct('healthStatus')).sort()).toEqual([
      'Degraded',
      'Down',
      'Healthy',
    ]);
  });

  it('gives every incident a matching timeline', async () => {
    await runSeed();
    for (const incident of await Incident.find()) {
      const entries = await IncidentUpdate.find({ incident: incident._id }).sort({ createdAt: 1 });
      expect(entries[0].type).toBe('incident_created');
      expect(entries.findLast((entry) => entry.newStatus).newStatus).toBe(incident.status);
      expect(entries.some((e) => e.type === 'incident_assigned')).toBe(
        Boolean(incident.assignedTo),
      );
      if (incident.status === 'Resolved') {
        expect(incident.rootCause && incident.resolutionDetails).toBeTruthy();
      }
    }
  });

  it('adds nothing on a second run and keeps changes people made', async () => {
    await runSeed();
    const before = await countAll();
    await Service.updateOne({ name: 'Payments API' }, { healthStatus: 'Healthy' });
    const [first] = await Incident.find().sort({ _id: 1 });
    await Incident.updateOne({ _id: first._id }, { title: 'Renamed by an admin' });

    await runSeed();
    expect(await countAll()).toEqual(before);
    expect((await Service.findOne({ name: 'Payments API' })).healthStatus).toBe('Healthy');
    expect((await Incident.findById(first._id)).title).toBe('Renamed by an admin');
  });

  it('uses records that already exist instead of replacing them', async () => {
    const mine = await Service.create({ name: 'payments api', description: 'My own service' });
    await runSeed();
    expect(await Service.countDocuments()).toBe(5);
    expect((await Service.findById(mine._id)).description).toBe('My own service');
    expect(await Incident.countDocuments({ service: mine._id })).toBe(3);
  });

  it('feeds the dashboard and lets both roles log in', async () => {
    await runSeed();
    for (const [email, password] of [
      [settings.ADMIN_EMAIL, settings.ADMIN_PASSWORD],
      ['priya@example.com', settings.DEMO_PASSWORD],
    ]) {
      const agent = request.agent(app);
      await agent.post('/api/auth/login').send({ email, password }).expect(200);
      const { body } = await agent.get('/api/dashboard').expect(200);
      expect(body.data.services).toEqual({
        total: 5,
        byHealth: { Healthy: 3, Degraded: 1, Down: 1 },
      });
      expect(body.data.incidents).toMatchObject({
        total: 10,
        byStatus: { Open: 2, Investigating: 2, Resolved: 6 },
      });
      expect(body.data.averageResolutionMs).toBeGreaterThan(0);
    }
  });
});
