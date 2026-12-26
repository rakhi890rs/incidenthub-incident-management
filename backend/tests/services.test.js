import { beforeEach, describe, expect, it } from 'vitest';
import { createService, createTeam, reportIncident } from './helpers.js';

let admin, asha;
beforeEach(async () => ({ admin, asha } = await createTeam()));

const details = { name: 'Auth Service', description: 'Signs users in' };

describe('services', () => {
  it('lets an admin create and edit a service', async () => {
    const service = await createService(admin);
    expect(service.healthStatus).toBe('Healthy');

    const res = await admin.agent
      .patch(`/api/services/${service._id}`)
      .send({ healthStatus: 'Down' })
      .expect(200);
    expect(res.body.data).toMatchObject({ name: 'Payments API', healthStatus: 'Down' });
  });

  it('stops an engineer creating or editing a service', async () => {
    const service = await createService(admin);
    await asha.agent.post('/api/services').send(details).expect(403);
    await asha.agent.patch(`/api/services/${service._id}`).send({ name: 'Hacked' }).expect(403);
  });

  it('rejects duplicate names, bad input and bad ids', async () => {
    await createService(admin, 'Auth Service');
    await admin.agent
      .post('/api/services')
      .send({ ...details, name: 'AUTH service' })
      .expect(409);
    await admin.agent.post('/api/services').send({ name: '' }).expect(400);
    await admin.agent
      .post('/api/services')
      .send({ ...details, healthStatus: 'Fine' })
      .expect(400);
    await admin.agent.get('/api/services/not-an-id').expect(400);
    await admin.agent.get('/api/services/507f1f77bcf86cd799439011').expect(404);
  });

  it('counts the incidents of each service', async () => {
    const payments = await createService(admin);
    await createService(admin, 'Auth Service');
    await reportIncident(asha, payments);

    const res = await asha.agent.get('/api/services').expect(200);
    const counts = res.body.data.map((s) => [s.name, s.incidentCount, s.activeIncidentCount]);
    expect(counts).toEqual([
      ['Auth Service', 0, 0],
      ['Payments API', 1, 1],
    ]);
  });
});

describe('users', () => {
  it('lists engineers for admins only, without passwords', async () => {
    const res = await admin.agent.get('/api/users?role=Engineer').expect(200);
    expect(res.body.data.map((u) => u.name)).toEqual(['Asha', 'Ravi']);
    expect(JSON.stringify(res.body)).not.toContain('password');
    await asha.agent.get('/api/users').expect(403);
  });
});
