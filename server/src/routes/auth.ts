import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { query } from '../db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many login attempts, please try again later' }
});

router.post('/login', loginLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const users = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (users.rows.length === 0) {
      res.status(400).json({ error: 'Invalid credentials' });
      return;
    }

    const user = users.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      res.status(400).json({ error: 'Invalid credentials' });
      return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('FATAL ERROR: JWT_SECRET is not defined.');
      res.status(500).json({ error: 'Internal server error' });
      return;
    }

    const token = jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: '1d' });

    delete user.password;
    res.json({ user, token });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/me', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await query('SELECT id, name, email, role FROM users WHERE id = $1', [req.user?.id]);
    if (users.rows.length === 0) { res.status(404).json({ error: 'User not found' }); return; }
    res.json({ user: users.rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/register-employee', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user?.role !== 'admin') { res.status(403).json({ error: 'Admins only' }); return; }

    const { name, email, password } = req.body;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
      [name, email, hashedPassword, 'employee']
    );

    res.status(201).json({ user: newUser.rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/employees', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user?.role !== 'admin') { res.status(403).json({ error: 'Admins only' }); return; }

    const employees = await query('SELECT id, name, email, role, created_at FROM users WHERE role = $1 ORDER BY created_at DESC', ['employee']);
    res.json(employees.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
