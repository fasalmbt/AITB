import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import React from 'react';
import { AuthProvider, useAuth } from '../../src/context/AuthContext';

const TestComponent = () => {
  const { user, token, login, logout } = useAuth();

  return (
    <div>
      <div data-testid="token">{token || 'no-token'}</div>
      <div data-testid="user">{user ? user.name : 'no-user'}</div>
      <button onClick={() => login({ id: '1', name: 'John Doe', email: 'john@test.com', role: 'admin' }, 'test-token')}>
        Login
      </button>
      <button onClick={logout}>Logout</button>
    </div>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('provides null token and user initially', () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId('token').textContent).toBe('no-token');
    expect(screen.getByTestId('user').textContent).toBe('no-user');
  });

  it('updates state and localStorage on login', () => {
    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    act(() => {
      screen.getByText('Login').click();
    });

    expect(screen.getByTestId('token').textContent).toBe('test-token');
    expect(screen.getByTestId('user').textContent).toBe('John Doe');
    expect(localStorage.getItem('token')).toBe('test-token');
    expect(localStorage.getItem('user')).toContain('John Doe');
  });

  it('clears state and localStorage on logout', () => {

    localStorage.setItem('token', 'test-token');
    localStorage.setItem('user', JSON.stringify({ name: 'John Doe' }));

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId('token').textContent).toBe('test-token');

    act(() => {
      screen.getByText('Logout').click();
    });

    expect(screen.getByTestId('token').textContent).toBe('no-token');
    expect(localStorage.getItem('token')).toBeNull();
  });
});
