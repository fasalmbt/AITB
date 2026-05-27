import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: { id: string; role: string };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Access denied. No token provided.' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('FATAL ERROR: JWT_SECRET is not defined.');
    res.status(500).json({ error: 'Internal server error.' });
    return;
  }

  jwt.verify(token, secret, (err, decoded: any) => {
    if (err) {
      res.status(403).json({ error: 'Invalid token.' });
      return;
    }
    req.user = { id: (decoded as any).id, role: (decoded as any).role };
    next();
  });
};
