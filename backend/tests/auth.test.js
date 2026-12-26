import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { app, loginAs, PASSWORD } from './helpers.js';

const newUser = { name: 'Asha Rao', email: 'asha@test.dev', password: PASSWORD };
const register = (body) => request(app).post('/api/auth/register').send(body);

describe('registration', () => {
  it('creates an engineer, sets an httpOnly cookie and hides the password', async () => {
    const res = await register(newUser).expect(201);

    expect(res.body.data).toMatchObject({ email: 'asha@test.dev', role: 'Engineer' });
    expect(JSON.stringify(res.body)).not.toContain('password');
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);

    const saved = await User.findOne({ email: newUser.email }).select('+password');
    expect(saved.password).toMatch(/^\$2/);
  });

  it('ignores a role sent by the client', async () => {
    const res = await register({ ...newUser, role: 'Admin' }).expect(201);
    expect(res.body.data.role).toBe('Engineer');
  });

  it('rejects a duplicate email, whatever its letter case', async () => {
    await register(newUser).expect(201);
    await register({ ...newUser, email: 'ASHA@test.dev' }).expect(409);
  });

  it('rejects invalid input and names each field', async () => {
    const res = await register({ name: 'A', email: 'nope', password: '123' }).expect(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(['name', 'email', 'password']);
  });
});

describe('login and session', () => {
  it('logs in, remembers the user, and logs out', async () => {
    const { agent, email } = await loginAs('Asha');
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.data.email).toBe(email);

    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/auth/me').expect(401);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register(newUser);
    const login = (body) => request(app).post('/api/auth/login').send(body).expect(401);
    const wrongPassword = await login({ email: newUser.email, password: 'wrong-password' });
    const unknownEmail = await login({ email: 'nobody@test.dev', password: PASSWORD });
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('rejects a MongoDB operator sent instead of text', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: { $gt: '' } })
      .expect(400);
  });

  it('blocks protected routes without a cookie or with a forged one', async () => {
    for (const path of ['/api/services', '/api/incidents', '/api/dashboard', '/api/users']) {
      await request(app).get(path).expect(401);
    }
    await request(app)
      .get('/api/incidents')
      .set('Cookie', 'incidenthub_token=forged.token.here')
      .expect(401);
  });

  it('limits repeated failed logins', async () => {
    const strictApp = createApp({ authAttemptLimit: 2 });
    const attempt = () =>
      request(strictApp).post('/api/auth/login').send({ email: 'a@test.dev', password: 'wrong' });
    await attempt().expect(401);
    await attempt().expect(401);
    await attempt().expect(429);
  });
});
