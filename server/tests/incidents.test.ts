import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import incidentRoutes from '../src/routes/incidents';

vi.mock('../src/db', () => ({ query: vi.fn() }));
vi.mock('../src/socket', () => ({
  getIo: vi.fn(() => ({
    to: vi.fn().mockReturnThis(),
    emit: vi.fn()
  }))
}));

vi.mock('../src/middleware/auth', () => ({
  authenticateToken: (req: any, res: any, next: any) => {
    req.user = { id: 'test-user-id' };
    next();
  }
}));

import { query } from '../src/db';
import { getIo } from '../src/socket';

const app = express();
app.use(express.json());
app.use('/api/incidents', incidentRoutes);

describe('Incidents Routes', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('GET /api/incidents - should return all incidents', async () => {
    const mockIncidents = [{ id: '1', title: 'Test Incident' }];
    (query as any).mockResolvedValueOnce({ rows: mockIncidents });

    const res = await request(app).get('/api/incidents');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockIncidents);
  });

  it('GET /api/incidents/:id - should return single incident', async () => {
    const mockIncident = { id: '1', title: 'Test Incident' };
    (query as any).mockResolvedValueOnce({ rows: [mockIncident] });

    const res = await request(app).get('/api/incidents/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockIncident);
  });

  it('POST /api/incidents - should create an incident', async () => {
    const mockIncident = { id: '1', title: 'New Incident', priority: 'High' };
    (query as any).mockResolvedValueOnce({ rows: [mockIncident] });

    const res = await request(app)
      .post('/api/incidents')
      .send({ title: 'New Incident', description: 'Desc', priority: 'High' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockIncident);
  });

  it('PUT /api/incidents/:id/status - should update status', async () => {
    const mockIncident = { id: '1', status: 'investigating' };
    (query as any).mockResolvedValueOnce({ rows: [mockIncident] });

    const res = await request(app)
      .put('/api/incidents/1/status')
      .send({ status: 'investigating' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockIncident);
  });

  it('POST /api/incidents/:id/timeline - should add event and emit socket', async () => {
    const mockEvent = { id: 'event-1', content: 'Test note', incident_id: '1', type: 'manual' };

    (query as any).mockResolvedValueOnce({ rows: [mockEvent] });

    (query as any).mockResolvedValueOnce({ rows: [{ name: 'Test User' }] });

    const res = await request(app)
      .post('/api/incidents/1/timeline')
      .send({ content: 'Test note' });

    expect(res.status).toBe(201);
    expect(res.body.content).toBe('Test note');
    expect(getIo).toHaveBeenCalled();
  });
});
