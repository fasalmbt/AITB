import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../../src/pages/Dashboard';
import { incidentsApi } from '../../src/api';

vi.mock('../../src/api', () => ({
  incidentsApi: {
    getAll: vi.fn()
  }
}));

vi.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { name: 'Admin', role: 'admin' }, token: 'mock-token' })
}));

describe('Dashboard Page', () => {
  it('renders incidents after fetch', async () => {
    (incidentsApi.getAll as any).mockResolvedValueOnce({
      data: [
        { id: '1', title: 'Server Down', status: 'open', priority: 'Critical', created_at: new Date().toISOString() }
      ]
    });

    render(<MemoryRouter><Dashboard /></MemoryRouter>);

    await waitFor(() => {
      expect(screen.getByText('Server Down')).toBeInTheDocument();
      expect(screen.getByText('Critical')).toBeInTheDocument();
    });
  });
});
