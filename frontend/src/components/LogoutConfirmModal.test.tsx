import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { LogoutConfirmModal } from './LogoutConfirmModal';

describe('LogoutConfirmModal (T-107)', () => {
  afterEach(() => {
    cleanup();
  });

  it('does not render when isOpen is false', () => {
    render(
      <LogoutConfirmModal
        isOpen={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.queryByTestId('logout-confirm-modal')).not.toBeInTheDocument();
  });

  it('renders dialog and triggers onConfirm / onCancel actions', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <LogoutConfirmModal
        isOpen={true}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByTestId('logout-confirm-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('logout-cancel-btn'));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('logout-confirm-btn'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when pressing Escape', () => {
    const onCancel = vi.fn();

    render(
      <LogoutConfirmModal
        isOpen={true}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('disables buttons and ignores Escape while submitting', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <LogoutConfirmModal
        isOpen={true}
        isSubmitting={true}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(screen.getByTestId('logout-cancel-btn')).toBeDisabled();
    expect(screen.getByTestId('logout-confirm-btn')).toBeDisabled();
    expect(screen.getByTestId('logout-close-btn')).toBeDisabled();
    expect(screen.getByTestId('logout-confirm-btn')).toHaveTextContent(/Signing out/i);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();
  });
});