import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationsApi } from '../api';
import { io, Socket } from 'socket.io-client';
import { format } from 'date-fns';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;

    notificationsApi.getAll().then(res => setNotifications(res.data)).catch(console.error);

    const socket: Socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000');
    socket.emit('authenticate_user', user.id);

    socket.on('new_notification', (notif: any) => {
      setNotifications(prev => [notif, ...prev]);
    });

    return () => { socket.disconnect(); };
  }, [user]);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleNotificationClick = async (notif: any) => {
    setShowDropdown(false);
    if (!notif.is_read) {
      await notificationsApi.markRead(notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
    }
    navigate(`/incident/${notif.incident_id}`);
  };

  return (
    <nav className="navbar no-print" style={{ position: 'relative' }}>
      <Link to="/" style={{ textDecoration: 'none' }}>
        <h1>AITB Incident Tracker</h1>
      </Link>
      <div>
        {user ? (
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>

            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', position: 'relative', top: '2px' }}
              >
                🔔
                {unreadCount > 0 && (
                  <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--danger)', color: 'white', borderRadius: '50%', padding: '2px 6px', fontSize: '10px', fontWeight: 'bold' }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {showDropdown && (
                <div style={{ position: 'absolute', top: '35px', right: '-10px', width: '340px', background: '#fff', border: '1px solid var(--border-color)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 100, maxHeight: '400px', overflowY: 'auto' }}>
                  <h4 style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', margin: 0, fontSize: '14px', background: '#f8fafc', borderRadius: '8px 8px 0 0' }}>Alerts</h4>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '24px 16px', fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>You're all caught up!</div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', cursor: 'pointer', background: n.is_read ? '#fff' : '#eff6ff', transition: 'background 0.2s' }}
                      >
                        <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: 'var(--text-main)', fontWeight: n.is_read ? 400 : 600 }}>{n.message}</p>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{n.incident_title} • {format(new Date(n.created_at), 'MMM dd, HH:mm')}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {user.role === 'admin' && (
              <Link to="/admin" style={{ textDecoration: 'none', color: 'var(--primary)', fontWeight: 600, fontSize: '14px' }}>
                Admin Panel
              </Link>
            )}
            <span style={{ fontSize: '14px', color: 'var(--text-muted)', borderLeft: '1px solid var(--border-color)', paddingLeft: '20px' }}>
              {user.name} ({user.role})
            </span>
            <button className="btn-primary" onClick={logout}>Logout</button>
          </div>
        ) : null}
      </div>
    </nav>
  );
};
