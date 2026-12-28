import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Ticket from '../src/models/Ticket.js';
import RuleConfig from '../src/models/RuleConfig.js';

let mongoServer;
let app;
let opsToken;
let techToken;
let leadToken;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-jwt-secret-sentinel';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Ticket.deleteMany({}),
    RuleConfig.deleteMany({})
  ]);

  const passwordHash = await bcrypt.hash('sentinel123', 8);
  await User.create([
    { name: 'Riya Patel', email: 'ops@sentinel.dev', passwordHash, role: 'ops', team: 'operations' },
    { name: 'Marcus Chen', email: 'tech@sentinel.dev', passwordHash, role: 'tech', team: 'engineering' },
    { name: 'Elena Vance', email: 'lead@sentinel.dev', passwordHash, role: 'lead', team: 'leadership' }
  ]);

  const opsLogin = await request(app).post('/api/auth/login').send({
    email: 'ops@sentinel.dev',
    password: 'sentinel123'
  });
  const techLogin = await request(app).post('/api/auth/login').send({
    email: 'tech@sentinel.dev',
    password: 'sentinel123'
  });
  const leadLogin = await request(app).post('/api/auth/login').send({
    email: 'lead@sentinel.dev',
    password: 'sentinel123'
  });

  opsToken = opsLogin.body.token;
  techToken = techLogin.body.token;
  leadToken = leadLogin.body.token;
});

describe('Sentinel REST API', () => {
  test('rejects unauthenticated access to protected ticket routes', async () => {
    const res = await request(app).get('/api/tickets');
    expect(res.status).toBe(401);
  });

  test('creates ticket with rule-based score and enforces role workflow handoffs', async () => {
    const created = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${opsToken}`)
      .send({
        title: 'EU payment webhook failures',
        description: 'Callbacks timing out at edge gateway',
        category: 'billing',
        severity: 'outage',
        impact: 'organization',
        tags: ['payments', 'edge']
      });

    expect(created.status).toBe(201);
    expect(created.body.ticket.ticketKey).toMatch(/^SEN-\d+$/);
    expect(created.body.ticket.priorityScore).toBe(79);
    expect(created.body.ticket.priorityTier).toBe('critical');
    expect(created.body.ticket.status).toBe('incoming');

    const ticketId = created.body.ticket._id;

    const techIllegal = await request(app)
      .patch(`/api/tickets/${ticketId}/transition`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({ toStatus: 'triaged' });
    expect(techIllegal.status).toBe(403);

    const opsTriage = await request(app)
      .patch(`/api/tickets/${ticketId}/transition`)
      .set('Authorization', `Bearer ${opsToken}`)
      .send({ toStatus: 'triaged', note: 'Confirmed blast radius' });
    expect(opsTriage.status).toBe(200);
    expect(opsTriage.body.ticket.status).toBe('triaged');

    const techStart = await request(app)
      .patch(`/api/tickets/${ticketId}/transition`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({ toStatus: 'in_progress', assignee: 'Marcus Chen' });
    expect(techStart.status).toBe(200);
    expect(techStart.body.ticket.status).toBe('in_progress');

    const techResolve = await request(app)
      .patch(`/api/tickets/${ticketId}/transition`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({ toStatus: 'resolved', note: 'Pool size increased' });
    expect(techResolve.status).toBe(200);
    expect(techResolve.body.ticket.resolvedAt).toBeTruthy();

    const techClose = await request(app)
      .patch(`/api/tickets/${ticketId}/transition`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({ toStatus: 'closed' });
    expect(techClose.status).toBe(403);

    const leadClose = await request(app)
      .patch(`/api/tickets/${ticketId}/transition`)
      .set('Authorization', `Bearer ${leadToken}`)
      .send({ toStatus: 'closed', note: 'Verified metrics stable' });
    expect(leadClose.status).toBe(200);
    expect(leadClose.body.ticket.status).toBe('closed');
  });

  test('supports search filtering, analytics aggregation, and safe CSV export', async () => {
    await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${opsToken}`)
      .send({
        title: '=SUM(1,2) Auth token expiry spike',
        description: 'SSO tokens expire early',
        category: 'security',
        severity: 'degraded',
        impact: 'department'
      });

    await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${opsToken}`)
      .send({
        title: 'Minor CSV column label typo',
        description: 'Export header capitalization',
        category: 'product',
        severity: 'request',
        impact: 'single_user'
      });

    const filtered = await request(app)
      .get('/api/tickets?search=   token   &priority=high')
      .set('Authorization', `Bearer ${opsToken}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.tickets).toHaveLength(1);
    expect(filtered.body.tickets[0].title).toContain('Auth token expiry');

    const invalidId = await request(app)
      .get('/api/tickets/not-a-valid-id')
      .set('Authorization', `Bearer ${opsToken}`);
    expect(invalidId.status).toBe(400);

    const analytics = await request(app)
      .get('/api/analytics?days=7')
      .set('Authorization', `Bearer ${opsToken}`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.overview.totalTickets).toBe(2);
    expect(analytics.body.resolutionTrend).toHaveLength(7);

    const csvRes = await request(app)
      .get('/api/reports/export?format=csv&category=security')
      .set('Authorization', `Bearer ${opsToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain("'=SUM(1,2) Auth token expiry spike");
    expect(csvRes.text).not.toContain('Minor CSV column label typo');
  });

  test('allows only lead to update scoring rules and rescores open tickets', async () => {
    await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${opsToken}`)
      .send({
        title: 'Slow analytics warehouse query',
        description: 'Report timeouts',
        category: 'data_pipeline',
        severity: 'bug',
        impact: 'team'
      });

    const opsRuleAttempt = await request(app)
      .put('/api/rules')
      .set('Authorization', `Bearer ${opsToken}`)
      .send({ category: { data_pipeline: 35 } });
    expect(opsRuleAttempt.status).toBe(403);

    const leadUpdate = await request(app)
      .put('/api/rules')
      .set('Authorization', `Bearer ${leadToken}`)
      .send({ category: { data_pipeline: 35 } });
    expect(leadUpdate.status).toBe(200);

    const listAfter = await request(app)
      .get('/api/tickets')
      .set('Authorization', `Bearer ${leadToken}`);
    expect(listAfter.body.tickets[0].priorityScore).toBe(62);
    expect(listAfter.body.tickets[0].priorityTier).toBe('high');
  });
});
