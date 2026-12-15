import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import api, { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from './LoginPage';

describe('LoginPage & AuthContext integration (T-106)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows validation error when submitting empty form without calling API', async () => {
    const postSpy = vi.spyOn(api, 'post');

    render(
      <AuthProvider>
        <LoginPage onLoginSuccess={vi.fn()} onCancel={vi.fn()} />
      </AuthProvider>
    );

    fireEvent.click(screen.getByTestId('login-submit-btn'));

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'Συμπληρώστε username και password.'
    );
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('toggles password visibility and fills credentials via quick-fill buttons', () => {
    render(
      <AuthProvider>
        <LoginPage onLoginSuccess={vi.fn()} onCancel={vi.fn()} />
      </AuthProvider>
    );

    const passwordInput = screen.getByTestId('password-input') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Εμφάνιση κωδικού' }));
    expect(passwordInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: /Προμηθειών/i }));
    expect((screen.getByTestId('username-input') as HTMLInputElement).value).toBe('admin_procurement');
    expect(passwordInput.value).toBe('password');
  });

  it('stores JWT and user in localStorage and invokes onLoginSuccess on valid login', async () => {
    const mockAuthUser = {
      token: 'jwt.access.token',
      userId: 2,
      username: 'admin_procurement',
      role: 'PROCUREMENT_OFFICER',
      roleDescription: 'Αξιωματικός Προμηθειών',
      isRoleAdmin: true,
      isSystemAdmin: false,
      mustChangePassword: false,
    };

    vi.spyOn(api, 'post').mockResolvedValueOnce({ data: mockAuthUser });
    const onLoginSuccess = vi.fn();

    render(
      <AuthProvider>
        <LoginPage onLoginSuccess={onLoginSuccess} onCancel={vi.fn()} />
      </AuthProvider>
    );

    fireEvent.change(screen.getByTestId('username-input'), {
      target: { value: 'admin_procurement' },
    });
    fireEvent.change(screen.getByTestId('password-input'), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByTestId('login-submit-btn'));

    await waitFor(() => expect(onLoginSuccess).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt.access.token');
    expect(JSON.parse(localStorage.getItem(USER_STORAGE_KEY)!).username).toBe('admin_procurement');
  });

  it('displays 423 locked account error alert returned from backend', async () => {
    const lockedError = new AxiosError(
      'Locked',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 423,
        statusText: 'Locked',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: { message: 'Ο λογαριασμός είναι προσωρινά κλειδωμένος.' },
      }
    );

    vi.spyOn(api, 'post').mockRejectedValueOnce(lockedError);

    render(
      <AuthProvider>
        <LoginPage onLoginSuccess={vi.fn()} onCancel={vi.fn()} />
      </AuthProvider>
    );

    fireEvent.change(screen.getByTestId('username-input'), {
      target: { value: 'admin_commander' },
    });
    fireEvent.change(screen.getByTestId('password-input'), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByTestId('login-submit-btn'));

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'Ο λογαριασμός είναι προσωρινά κλειδωμένος.'
    );
  });
});