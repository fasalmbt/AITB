import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import AdminPanel from '../../src/pages/AdminPanel';
import { authApi } from '../../src/api';

vi.mock('../../src/api', () => ({
  authApi: {
    getEmployees: vi.fn()
  }
}));

describe('Admin Panel', () => {
  it('renders employee list', async () => {
    (authApi.getEmployees as any).mockResolvedValueOnce({
      data: [{ id: '1', name: 'John Doe', email: 'john@test.com', role: 'employee' }]
    });

    render(<MemoryRouter><AdminPanel /></MemoryRouter>);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('john@test.com')).toBeInTheDocument();
    });
  });
});
