import express, { Request, Response, NextFunction } from 'express';
import { query } from '../db';
import { getIo } from '../socket';

const router = express.Router();

const requireApiKey = (req: Request, res: Response, next: NextFunction): void => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== process.env.WEBHOOK_SECRET) {
    res.status(401).json({ error: 'Unauthorized webhook access' });
    return;
  }
  next();
};

router.post('/incident/:id/event', requireApiKey, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { type, content, timestamp } = req.body;

    const eventTime = timestamp ? new Date(timestamp) : new Date();

    const newEvent = await query(
      'INSERT INTO timeline_events (incident_id, type, timestamp, content) VALUES ($1, $2, $3, $4) RETURNING *',
      [id, type, eventTime, content]
    );

    const eventToEmit = newEvent.rows[0];

    getIo().to(id).emit('timeline_update', { action: 'add', event: eventToEmit });

    res.status(201).json({ success: true, event: eventToEmit });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

export default router;
