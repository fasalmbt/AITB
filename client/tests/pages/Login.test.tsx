import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import Login from '../../src/pages/Login';
import { authApi } from '../../src/api';
import { AuthProvider } from '../../src/context/AuthContext';

vi.mock('../../src/api', () => ({
  authApi: {
    login: vi.fn()
  }
}));

const renderLogin = () => {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('Login Page', () => {
  it('renders login form', () => {
    renderLogin();
    expect(screen.getByText('Company Login')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows error on failed login', async () => {
    (authApi.login as any).mockRejectedValueOnce({
      response: { data: { error: 'Invalid credentials' } }
    });

    const { container } = renderLogin();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'test@test.com' } });
    fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  it('submits form successfully', async () => {
    (authApi.login as any).mockResolvedValueOnce({
      data: { token: 'mock-token', user: { name: 'Test' } }
    });

    const { container } = renderLogin();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'admin@company.com' } });
    fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: 'admin123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({ email: 'admin@company.com', password: 'admin123' });
    });
  });
});
