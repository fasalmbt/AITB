import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api';

interface Props {
  children: JSX.Element;
}

// ── PrivateRoute ────────────────────────────────────────────────────────────
// Validates that the stored JWT is still accepted by the server.
// If not, logs the user out and sends them to /login.
export const PrivateRoute: React.FC<Props> = ({ children }) => {
  const { token, logout } = useAuth();
  const [isValidating, setIsValidating] = useState(true);

  useEffect(() => {
    const validate = async () => {
      if (!token) {
        setIsValidating(false);
        return;
      }
      try {
        await authApi.me();
      } catch {
        // Token is expired or invalid — clear session
        logout();
      } finally {
        setIsValidating(false);
      }
    };
    validate();
  }, [token, logout]);

  if (isValidating) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Validating session...
      </div>
    );
  }

  return token ? children : <Navigate to="/login" replace />;
};

// ── AdminRoute ──────────────────────────────────────────────────────────────
// Self-contained: checks token exists AND role is admin.
// No need to wrap with PrivateRoute — it handles everything itself.
export const AdminRoute: React.FC<Props> = ({ children }) => {
  const { token, user, logout } = useAuth();
  const [isValidating, setIsValidating] = useState(true);

  useEffect(() => {
    const validate = async () => {
      if (!token) {
        setIsValidating(false);
        return;
      }
      try {
        await authApi.me();
      } catch {
        logout();
      } finally {
        setIsValidating(false);
      }
    };
    validate();
  }, [token, logout]);

  if (isValidating) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Validating session...
      </div>
    );
  }

  // Not logged in at all
  if (!token || !user) return <Navigate to="/login" replace />;

  // Logged in but not admin — send to dashboard, not login
  if (user.role !== 'admin') return <Navigate to="/" replace />;

  return children;
};