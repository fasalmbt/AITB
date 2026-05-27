import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import authRoutes from '../src/routes/auth';

vi.mock('../src/db', () => ({
  query: vi.fn(),
}));
import { query } from '../src/db';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Auth Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  describe('POST /api/auth/login', () => {
    it('should return 400 for invalid email', async () => {
      (query as any).mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'wrong@test.com', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Invalid credentials' });
    });

    it('should return token and user for valid credentials', async () => {
      const mockUser = {
        id: 'user-1',
        name: 'Test User',
        email: 'test@company.com',
        password: await bcrypt.hash('password123', 10),
        role: 'admin',
      };

      (query as any).mockResolvedValueOnce({ rows: [mockUser] });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@company.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user.email).toBe('test@company.com');
    });
  });
});
