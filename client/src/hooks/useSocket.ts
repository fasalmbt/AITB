import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

export const useSocket = (incidentId?: string, onTimelineUpdate?: (payload: any) => void, userId?: string) => {
  const socketRef = useRef<Socket | null>(null);

  const stableUpdateHandler = useCallback((payload: any) => {
    if (onTimelineUpdate) onTimelineUpdate(payload);
  }, [onTimelineUpdate]);

  useEffect(() => {
    socketRef.current = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000');

    if (userId) {
      socketRef.current.emit('authenticate_user', userId);
    }

    if (incidentId) {
      socketRef.current.emit('join_incident', incidentId);
    }

    if (onTimelineUpdate) {
      socketRef.current.on('timeline_update', stableUpdateHandler);
    }

    return () => {
      if (incidentId) socketRef.current?.emit('leave_incident', incidentId);
      socketRef.current?.disconnect();
    };
  }, [incidentId, stableUpdateHandler, userId]);

  return socketRef.current;
};
