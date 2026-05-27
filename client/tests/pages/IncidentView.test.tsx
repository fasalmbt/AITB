import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import IncidentView from '../../src/pages/IncidentView';
import { incidentsApi, authApi } from '../../src/api';

vi.mock('../../src/api', () => ({
  incidentsApi: {
    getById: vi.fn(),
    getTimeline: vi.fn()
  },
  authApi: {
    getEmployees: vi.fn()
  }
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: '1' })
  };
});

vi.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { name: 'Admin', role: 'admin', id: '1' }, token: 'mock-token' })
}));

describe('IncidentView', () => {
  it('renders incident details', async () => {
    (incidentsApi.getById as any).mockResolvedValueOnce({
      data: { id: '1', title: 'System Crash', status: 'open', priority: 'High', description: 'Testing' }
    });
    (incidentsApi.getTimeline as any).mockResolvedValueOnce({ data: [] });
    (authApi.getEmployees as any).mockResolvedValueOnce({ data: [] });

    render(<MemoryRouter><IncidentView /></MemoryRouter>);

    await waitFor(() => {
      expect(screen.getByText(/System Crash/)).toBeInTheDocument();
      expect(screen.getByText(/Testing/)).toBeInTheDocument();
    });
  });
});
