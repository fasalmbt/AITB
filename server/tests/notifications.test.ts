import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import notificationRoutes from '../src/routes/notifications';

vi.mock('../src/db', () => ({ query: vi.fn() }));
vi.mock('../src/middleware/auth', () => ({
  authenticateToken: (req: any, res: any, next: any) => {
    req.user = { id: 'test-user' };
    next();
  }
}));

import { query } from '../src/db';
const app = express();
app.use(express.json());
app.use('/api/notifications', notificationRoutes);

describe('Notifications Routes', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('GET /api/notifications - returns user notifications', async () => {
    const mockNotifs = [{ id: '1', message: 'Test message', read: false }];
    (query as any).mockResolvedValueOnce({ rows: mockNotifs });

    const res = await request(app).get('/api/notifications');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockNotifs);
  });

  it('PUT /api/notifications/:id/read - marks notification read', async () => {
    (query as any).mockResolvedValueOnce({ rows: [{ id: '1', read: true }] });

    const res = await request(app).put('/api/notifications/1/read');
    expect(res.status).toBe(200);
    expect(res.body.read).toBe(true);
  });
});
