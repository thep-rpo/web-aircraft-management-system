import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import type { AuthUser } from '../types/auth';

function seedAuthUser(user: AuthUser) {
  localStorage.setItem(TOKEN_STORAGE_KEY, user.token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

describe('ProtectedRoute (T-106)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('calls onUnauthenticated and renders nothing when no user is logged in', () => {
    const onUnauthenticated = vi.fn();

    const { container } = render(
      <AuthProvider>
        <ProtectedRoute onUnauthenticated={onUnauthenticated}>
          <div>Secret Content</div>
        </ProtectedRoute>
      </AuthProvider>
    );

    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
    expect(container.textContent).toBe('');
  });

  it('renders 403 unauthorized view when user role does not match allowedRoles', () => {
    seedAuthUser({
      token: 'valid.token',
      userId: 3,
      username: 'admin_engineer',
      role: 'FLEET_ENGINEER',
      roleDescription: 'Μηχανικός Στόλου',
      isRoleAdmin: true,
      isSystemAdmin: false,
      mustChangePassword: false,
    });

    const onBackHome = vi.fn();

    render(
      <AuthProvider>
        <ProtectedRoute
          allowedRoles={['PROCUREMENT_OFFICER']}
          onUnauthenticated={vi.fn()}
          onBackHome={onBackHome}
        >
          <div>Procurement Contracts</div>
        </ProtectedRoute>
      </AuthProvider>
    );

    expect(screen.getByText('Μη Εξουσιοδοτημένη Πρόσβαση (403)')).toBeInTheDocument();
    expect(screen.queryByText('Procurement Contracts')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Επιστροφή στην Αρχική' }));
    expect(onBackHome).toHaveBeenCalledTimes(1);
  });

  it('renders children when user matches allowedRoles and requireRoleAdmin', () => {
    seedAuthUser({
      token: 'valid.token',
      userId: 2,
      username: 'admin_procurement',
      role: 'PROCUREMENT_OFFICER',
      roleDescription: 'Αξιωματικός Προμηθειών',
      isRoleAdmin: true,
      isSystemAdmin: false,
      mustChangePassword: false,
    });

    render(
      <AuthProvider>
        <ProtectedRoute
          allowedRoles={['PROCUREMENT_OFFICER']}
          requireRoleAdmin
          onUnauthenticated={vi.fn()}
        >
          <div>Procurement Contracts</div>
        </ProtectedRoute>
      </AuthProvider>
    );

    expect(screen.getByText('Procurement Contracts')).toBeInTheDocument();
  });
});