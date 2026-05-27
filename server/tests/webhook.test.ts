import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import webhookRoutes from '../src/routes/webhook';

vi.mock('../src/db', () => ({ query: vi.fn() }));
vi.mock('../src/socket', () => ({
  getIo: vi.fn(() => ({
    to: vi.fn().mockReturnThis(),
    emit: vi.fn()
  }))
}));

import { query } from '../src/db';
import { getIo } from '../src/socket';

const app = express();
app.use(express.json());
app.use('/api/webhook', webhookRoutes);

describe('Webhook Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.WEBHOOK_SECRET = 'test-secret';
  });

  it('POST /api/webhook/incident/:id/event - rejects without valid api key', async () => {
    const res = await request(app)
      .post('/api/webhook/incident/1/event')
      .send({ content: 'Log data', type: 'log' });

    expect(res.status).toBe(401);
  });

  it('POST /api/webhook/incident/:id/event - accepts valid api key and broadcasts', async () => {
    const mockEvent = { id: 'evt-1', content: 'Log data', type: 'log' };
    (query as any).mockResolvedValueOnce({ rows: [mockEvent] });

    const res = await request(app)
      .post('/api/webhook/incident/1/event')
      .set('x-api-key', 'test-secret')
      .send({ content: 'Log data', type: 'log' });

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual(mockEvent);
    expect(getIo).toHaveBeenCalled();
  });
});
