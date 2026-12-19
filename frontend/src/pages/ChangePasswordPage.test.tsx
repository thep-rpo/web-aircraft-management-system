import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ChangePasswordPage } from './ChangePasswordPage';
import { changePassword } from '../api/authApi';
import { extractApiErrorMessage } from '../api/axiosClient';

const mockMarkPasswordChanged = vi.fn();
let mockUser: { username: string; mustChangePassword: boolean } | null = {
  username: 'admin_procurement',
  mustChangePassword: false,
};

vi.mock('../api/authApi', () => ({
  changePassword: vi.fn(),
}));

vi.mock('../api/axiosClient', () => ({
  extractApiErrorMessage: vi.fn((err: unknown, fallback: string) =>
    err instanceof Error && err.message ? err.message : fallback
  ),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    markPasswordChanged: mockMarkPasswordChanged,
  }),
}));

describe('ChangePasswordPage (T-107)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = {
      username: 'admin_procurement',
      mustChangePassword: false,
    };
  });

  afterEach(() => {
    cleanup();
  });

  const fillForm = (current: string, next: string, confirm: string) => {
    fireEvent.change(screen.getByTestId('current-password-input'), {
      target: { value: current },
    });
    fireEvent.change(screen.getByTestId('new-password-input'), {
      target: { value: next },
    });
    fireEvent.change(screen.getByTestId('confirm-password-input'), {
      target: { value: confirm },
    });
  };

  it('renders optional mode with Back button and account username', () => {
    const onBack = vi.fn();

    render(
      <ChangePasswordPage
        mandatory={false}
        onBack={onBack}
        onSuccess={vi.fn()}
        onRequestLogout={vi.fn()}
      />
    );

    expect(screen.getByText('Account: admin_procurement')).toBeInTheDocument();
    expect(screen.queryByTestId('mandatory-password-banner')).not.toBeInTheDocument();
    expect(screen.queryByTestId('logout-btn')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('change-password-back-btn'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('falls back to default subtitle when user is null', () => {
    mockUser = null;

    render(
      <ChangePasswordPage
        onBack={vi.fn()}
        onSuccess={vi.fn()}
        onRequestLogout={vi.fn()}
      />
    );

    expect(screen.getByText('HAF Fleet & Procurement System')).toBeInTheDocument();
  });

  it('renders mandatory mode from user.mustChangePassword with Sign Out button and banner', () => {
    mockUser = {
      username: 'sysadmin',
      mustChangePassword: true,
    };
    const onRequestLogout = vi.fn();

    render(
      <ChangePasswordPage
        onBack={vi.fn()}
        onSuccess={vi.fn()}
        onRequestLogout={onRequestLogout}
      />
    );

    expect(screen.getByText('First-Login Security Step')).toBeInTheDocument();
    expect(screen.getByTestId('mandatory-password-banner')).toHaveTextContent(
      'Password change is required before accessing the system. Please set a new password to continue.'
    );
    expect(screen.queryByTestId('change-password-back-btn')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('logout-btn'));
    expect(onRequestLogout).toHaveBeenCalledTimes(1);
  });

  it('toggles visibility for all three password fields', () => {
    render(
      <ChangePasswordPage
        onBack={vi.fn()}
        onSuccess={vi.fn()}
        onRequestLogout={vi.fn()}
      />
    );

    const currentInput = screen.getByTestId('current-password-input') as HTMLInputElement;
    const newInput = screen.getByTestId('new-password-input') as HTMLInputElement;
    const confirmInput = screen.getByTestId('confirm-password-input') as HTMLInputElement;

    expect(currentInput.type).toBe('password');
    expect(newInput.type).toBe('password');
    expect(confirmInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show current password' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show new password' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show confirmation password' }));

    expect(currentInput.type).toBe('text');
    expect(newInput.type).toBe('text');
    expect(confirmInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Hide current password' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hide new password' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hide confirmation password' }));

    expect(currentInput.type).toBe('password');
    expect(newInput.type).toBe('password');
    expect(confirmInput.type).toBe('password');
  });

  it('enforces live password checklist and keeps submit disabled until all checks pass', () => {
    render(
      <ChangePasswordPage
        onBack={vi.fn()}
        onSuccess={vi.fn()}
        onRequestLogout={vi.fn()}
      />
    );

    const submitBtn = screen.getByTestId('change-password-submit-btn');
    const asciiItem = screen.getByText('Latin/ASCII characters only (no spaces)').closest('li');
    const differentItem = screen.getByText('Different from the current password').closest('li');
    const matchItem = screen.getByText('Matches confirmation password').closest('li');

    expect(submitBtn).toBeDisabled();

    // Non-Latin characters fail ASCII rule
    fillForm('OldPass1!', 'Κωδικός1!', 'Κωδικός1!');
    expect(asciiItem).toHaveClass('text-[#8b9479]');
    expect(submitBtn).toBeDisabled();

    // Spaces fail ASCII rule
    fillForm('OldPass1!', 'Abcd 1234!', 'Abcd 1234!');
    expect(asciiItem).toHaveClass('text-[#8b9479]');
    expect(submitBtn).toBeDisabled();

    // Same as current password fails different rule
    fillForm('SamePass1!', 'SamePass1!', 'SamePass1!');
    expect(asciiItem).toHaveClass('text-[#8fbf4a]');
    expect(differentItem).toHaveClass('text-[#8b9479]');
    expect(submitBtn).toBeDisabled();

    // Mismatched confirmation fails match rule
    fillForm('OldPass1!', 'NewStrong1!', 'Mismatch1!');
    expect(differentItem).toHaveClass('text-[#8fbf4a]');
    expect(matchItem).toHaveClass('text-[#8b9479]');
    expect(submitBtn).toBeDisabled();

    // All 8 rules satisfied
    fillForm('OldPass1!', 'NewStrong1!', 'NewStrong1!');
    const listItems = screen.getByTestId('password-checklist').querySelectorAll('li');
    expect(listItems).toHaveLength(8);
    listItems.forEach((item) => {
      expect(item).toHaveClass('text-[#8fbf4a]');
    });
    expect(submitBtn).toBeEnabled();
  });

  it('shows defensive validation errors on direct form submit without calling API', () => {
    render(
      <ChangePasswordPage
        onBack={vi.fn()}
        onSuccess={vi.fn()}
        onRequestLogout={vi.fn()}
      />
    );

    const form = screen.getByTestId('change-password-submit-btn').closest('form');
    expect(form).not.toBeNull();
    const htmlForm = form as HTMLFormElement;

    fireEvent.submit(htmlForm);
    expect(screen.getByTestId('change-password-error')).toHaveTextContent(
      'Current password is required.'
    );

    fillForm('OldPass1!', 'weak', 'weak');
    fireEvent.submit(htmlForm);
    expect(screen.getByTestId('change-password-error')).toHaveTextContent(
      'New password must be at least 8 Latin characters long and include uppercase, lowercase, a digit, and a special character.'
    );

    fillForm('SamePass1!', 'SamePass1!', 'SamePass1!');
    fireEvent.submit(htmlForm);
    expect(screen.getByTestId('change-password-error')).toHaveTextContent(
      'New password must be different from the current password.'
    );

    fillForm('OldPass1!', 'NewStrong1!', 'Different1!');
    fireEvent.submit(htmlForm);
    expect(screen.getByTestId('change-password-error')).toHaveTextContent(
      'New password and confirmation do not match.'
    );

    expect(changePassword).not.toHaveBeenCalled();
  });

  it('submits valid password change in optional mode, clears fields, and does not call onSuccess', async () => {
    let resolveRequest!: (value: { message: string }) => void;
    const pendingPromise = new Promise<{ message: string }>((resolve) => {
      resolveRequest = resolve;
    });
    vi.mocked(changePassword).mockReturnValueOnce(pendingPromise);

    const onSuccess = vi.fn();

    render(
      <ChangePasswordPage
        mandatory={false}
        onBack={vi.fn()}
        onSuccess={onSuccess}
        onRequestLogout={vi.fn()}
      />
    );

    fillForm('OldPass1!', 'NewStrong1!', 'NewStrong1!');
    fireEvent.click(screen.getByTestId('change-password-submit-btn'));

    expect(screen.getByTestId('change-password-submit-btn')).toBeDisabled();
    expect(screen.getByTestId('change-password-submit-btn')).toHaveTextContent(
      'Updating Password...'
    );

    resolveRequest({ message: 'Password updated!' });

    await waitFor(() => {
      expect(screen.getByTestId('change-password-success')).toHaveTextContent(
        'Password updated!'
      );
    });

    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'OldPass1!',
      newPassword: 'NewStrong1!',
    });
    expect(screen.getByTestId('current-password-input')).toHaveValue('');
    expect(screen.getByTestId('new-password-input')).toHaveValue('');
    expect(screen.getByTestId('confirm-password-input')).toHaveValue('');
    expect(mockMarkPasswordChanged).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('uses fallback success message and calls onSuccess in mandatory mode', async () => {
    vi.mocked(changePassword).mockResolvedValueOnce({ message: '' });
    const onSuccess = vi.fn();

    render(
      <ChangePasswordPage
        mandatory={true}
        onBack={vi.fn()}
        onSuccess={onSuccess}
        onRequestLogout={vi.fn()}
      />
    );

    fillForm('InitPass1!', 'NewStrong1!', 'NewStrong1!');
    fireEvent.click(screen.getByTestId('change-password-submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('change-password-success')).toHaveTextContent(
        'Password changed successfully.'
      );
    });

    expect(mockMarkPasswordChanged).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('displays API error message, skips markPasswordChanged/onSuccess, and clears error on edit', async () => {
    const apiError = new Error('Current password is incorrect.');
    vi.mocked(changePassword).mockRejectedValueOnce(apiError);
    const onSuccess = vi.fn();

    render(
      <ChangePasswordPage
        mandatory={true}
        onBack={vi.fn()}
        onSuccess={onSuccess}
        onRequestLogout={vi.fn()}
      />
    );

    fillForm('WrongOld1!', 'NewStrong1!', 'NewStrong1!');
    fireEvent.click(screen.getByTestId('change-password-submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('change-password-error')).toHaveTextContent(
        'Current password is incorrect.'
      );
    });

    expect(extractApiErrorMessage).toHaveBeenCalledWith(
      apiError,
      'Failed to change password. Please try again.'
    );
    expect(mockMarkPasswordChanged).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(screen.getByTestId('change-password-submit-btn')).toHaveTextContent(
      'Update Password'
    );
    expect(screen.getByTestId('change-password-submit-btn')).toBeEnabled();

    fireEvent.change(screen.getByTestId('current-password-input'), {
      target: { value: 'OldPass1!' },
    });
    expect(screen.queryByTestId('change-password-error')).not.toBeInTheDocument();
  });
});