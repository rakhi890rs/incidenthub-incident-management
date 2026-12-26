import request from 'supertest';
import { createApp } from '../src/app.js';
import { ROLES } from '../src/config/constants.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/authService.js';

export const PASSWORD = 'correct-horse-9';
export const app = createApp({ authAttemptLimit: 1000 });

// An agent keeps cookies between requests, like a browser does.
export async function loginAs(name, role = ROLES.ENGINEER) {
  const email = `${name.toLowerCase()}@test.dev`;
  const user = await User.create({ name, email, password: await hashPassword(PASSWORD), role });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { agent, id: String(user._id), email };
}

export async function createTeam() {
  return {
    admin: await loginAs('Admin', ROLES.ADMIN),
    asha: await loginAs('Asha'),
    ravi: await loginAs('Ravi'),
  };
}

export async function createService(admin, name = 'Payments API') {
  const res = await admin.agent
    .post('/api/services')
    .send({ name, description: 'Handles card payments' })
    .expect(201);
  return res.body.data;
}

export async function reportIncident(user, service, overrides = {}) {
  const res = await user.agent
    .post('/api/incidents')
    .send({
      title: 'Payments are failing',
      description: 'Customers see a 502 error at checkout',
      service: service._id,
      severity: 'SEV1',
      ...overrides,
    })
    .expect(201);
  return res.body.data;
}

export const FIX = { rootCause: 'Pool size too small', resolutionDetails: 'Raised pool to 50' };

export const setStatus = (user, incident, body) =>
  user.agent.patch(`/api/incidents/${incident._id}/status`).send(body);

export const assign = (user, incident, engineer) =>
  user.agent.patch(`/api/incidents/${incident._id}/assign`).send({ assignedTo: engineer.id });
