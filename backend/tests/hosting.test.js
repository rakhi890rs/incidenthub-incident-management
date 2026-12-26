import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { app } from './helpers.js';

afterEach(() => vi.restoreAllMocks());

describe('hosting', () => {
  it('reports healthy without a login, and never allows caching', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('reports 503 while the database is disconnected', async () => {
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(0);
    await request(app).get('/api/health').expect(503);
  });

  it('allows cookies only for the configured frontend', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it("does not lock out others at the same address after one person's failed logins", async () => {
    const strictApp = createApp({ authAttemptLimit: 1 });
    const attempt = (email) =>
      request(strictApp).post('/api/auth/login').send({ email, password: 'wrong' });
    await attempt('asha@test.dev').expect(401);
    await attempt('ASHA@test.dev').expect(429);
    await attempt('ravi@test.dev').expect(401);
  });
});
