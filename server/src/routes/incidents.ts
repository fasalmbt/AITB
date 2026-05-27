import express, { Request, Response } from 'express';
import { query } from '../db';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { getIo } from '../socket';

const router = express.Router();

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(`
      SELECT i.*, u.name as reporter_name
      FROM incidents i
      LEFT JOIN users u ON i.created_by = u.id
      ORDER BY i.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const result = await query(`
      SELECT i.*, u.name as reporter_name
      FROM incidents i
      LEFT JOIN users u ON i.created_by = u.id
      WHERE i.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, priority } = req.body;
    const result = await query(
      'INSERT INTO incidents (title, description, priority, created_by) VALUES ($1, $2, $3, $4) RETURNING *',
      [title, description, priority || 'Low', req.user?.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/:id/status', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['open', 'investigating', 'resolved'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const result = await query(
      'UPDATE incidents SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id/timeline', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const result = await query(`
      SELECT t.*, u.name as user_name
      FROM timeline_events t
      LEFT JOIN users u ON t.user_id = u.id
      WHERE t.incident_id = $1
      ORDER BY t.timestamp ASC
    `, [id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/:id/timeline', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { content, type, tagged_user_id } = req.body;
    const result = await query(
      'INSERT INTO timeline_events (incident_id, type, timestamp, content, user_id) VALUES ($1, $2, NOW(), $3, $4) RETURNING *',
      [id, type || 'manual', content, req.user?.id]
    );
    const addedEvent = result.rows[0];

    const userResult = await query('SELECT name FROM users WHERE id = $1', [req.user?.id]);
    addedEvent.user_name = userResult.rows[0]?.name;

    if (tagged_user_id) {
      const notifResult = await query(
        'INSERT INTO notifications (user_id, incident_id, message) VALUES ($1, $2, $3) RETURNING *',
        [tagged_user_id, id, `${addedEvent.user_name} tagged you in an incident note.`]
      );

      const notif = notifResult.rows[0];
      const incInfo = await query('SELECT title FROM incidents WHERE id = $1', [id]);
      notif.incident_title = incInfo.rows[0]?.title;

      getIo().to(`user_${tagged_user_id}`).emit('new_notification', notif);
    }

    getIo().to(id).emit('timeline_update', { action: 'add', event: addedEvent });

    res.status(201).json(addedEvent);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/timeline/:eventId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { eventId } = req.params;
    const { content } = req.body;
    
    const event = await query('SELECT user_id FROM timeline_events WHERE id = $1', [eventId]);
    if (event.rows.length === 0) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    if (event.rows[0].user_id !== req.user?.id && req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized' });
      return;
    }

    const result = await query(
      'UPDATE timeline_events SET content = $1 WHERE id = $2 RETURNING *',
      [content, eventId]
    );
    const updatedEvent = result.rows[0];

    getIo().to(updatedEvent.incident_id).emit('timeline_update', { action: 'edit', event: updatedEvent });

    res.json(updatedEvent);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
