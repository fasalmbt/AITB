import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/auth';
import webhookRoutes from './routes/webhook';
import incidentRoutes from './routes/incidents';
import notificationRoutes from './routes/notifications';
import { initSocket } from './socket';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

initSocket(server);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(helmet());

app.use('/api/auth', authRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/notifications', notificationRoutes);

app.get('/', (req, res) => {
  res.send('AITB Automated Incident Timeline API (Real-Time Edition) is active.');
});

server.listen(PORT, () => {
  console.log(`Real-Time Server running on port ${PORT}`);
});
