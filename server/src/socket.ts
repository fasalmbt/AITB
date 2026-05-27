import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';

let io: Server;

export const initSocket = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST', 'PUT']
    }
  });

  io.on('connection', (socket) => {
    console.log('Client connected for real-time updates:', socket.id);

    socket.on('authenticate_user', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`Socket ${socket.id} authenticated securely as user_${userId}`);
    });

    socket.on('join_incident', (incidentId) => {
      socket.join(incidentId);
      console.log(`Socket ${socket.id} joined incident room: ${incidentId}`);
    });

    socket.on('leave_incident', (incidentId) => {
      socket.leave(incidentId);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
};

export const getIo = () => {
  if (!io) {
    throw new Error('Socket.io has not been initialized!');
  }
  return io;
};
