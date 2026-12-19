import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { IdleWarningModal } from './IdleWarningModal';

describe('IdleWarningModal (T-107)', () => {
  afterEach(() => {
    cleanup();
  });

  it('does not render when isOpen is false', () => {
    render(
      <IdleWarningModal
        isOpen={false}
        remainingSeconds={120}
        onStaySignedIn={vi.fn()}
        onSignOutNow={vi.fn()}
      />
    );

    expect(screen.queryByTestId('idle-warning-modal')).not.toBeInTheDocument();
  });

  it('renders dialog, formats MM:SS countdown safely, and triggers callbacks', () => {
    const onStaySignedIn = vi.fn();
    const onSignOutNow = vi.fn();

    const { rerender } = render(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={120}
        onStaySignedIn={onStaySignedIn}
        onSignOutNow={onSignOutNow}
      />
    );

    const dialog = screen.getByTestId('idle-warning-modal');
    expect(dialog).toHaveAttribute('role', 'dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'idle-modal-title');
    expect(dialog).toHaveAttribute('aria-describedby', 'idle-modal-description');
    expect(screen.getByText('Session Timeout Warning')).toBeInTheDocument();

    const countdown = screen.getByTestId('idle-countdown');
    expect(countdown).toHaveAttribute('role', 'timer');
    expect(countdown).toHaveAttribute('aria-live', 'off');
    expect(countdown).toHaveTextContent('02:00');
    expect(countdown).toHaveClass('text-[#f0cf82]');

    expect(screen.queryByTestId('idle-warning-error')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('idle-stay-btn'));
    expect(onStaySignedIn).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('idle-signout-btn'));
    expect(onSignOutNow).toHaveBeenCalledTimes(1);

    rerender(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={65.9}
        onStaySignedIn={onStaySignedIn}
        onSignOutNow={onSignOutNow}
      />
    );
    expect(screen.getByTestId('idle-countdown')).toHaveTextContent('01:05');

    rerender(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={-5}
        onStaySignedIn={onStaySignedIn}
        onSignOutNow={onSignOutNow}
      />
    );
    expect(screen.getByTestId('idle-countdown')).toHaveTextContent('00:00');
  });

  it('switches to urgent styling when remainingSeconds is 15 or less', () => {
    const { rerender } = render(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={16}
        onStaySignedIn={vi.fn()}
        onSignOutNow={vi.fn()}
      />
    );

    expect(screen.getByTestId('idle-countdown')).toHaveClass('text-[#f0cf82]');
    expect(screen.getByTestId('idle-countdown')).toHaveTextContent('00:16');

    rerender(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={15}
        onStaySignedIn={vi.fn()}
        onSignOutNow={vi.fn()}
      />
    );

    expect(screen.getByTestId('idle-countdown')).toHaveClass('text-[#f08a73]');
    expect(screen.getByTestId('idle-countdown')).toHaveTextContent('00:15');
  });

  it('renders error alert when errorMsg is provided', () => {
    render(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={45}
        errorMsg="Unable to reach the database to extend your session. Please try again."
        onStaySignedIn={vi.fn()}
        onSignOutNow={vi.fn()}
      />
    );

    const alert = screen.getByTestId('idle-warning-error');
    expect(alert).toHaveAttribute('role', 'alert');
    expect(alert).toHaveTextContent(
      'Unable to reach the database to extend your session. Please try again.'
    );
  });

  it('disables both buttons and sets aria-busy when extending session', () => {
    render(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={30}
        isExtending={true}
        onStaySignedIn={vi.fn()}
        onSignOutNow={vi.fn()}
      />
    );

    const stayBtn = screen.getByTestId('idle-stay-btn');
    const signOutBtn = screen.getByTestId('idle-signout-btn');

    expect(stayBtn).toBeDisabled();
    expect(stayBtn).toHaveAttribute('aria-busy', 'true');
    expect(stayBtn).toHaveTextContent('Extending...');

    expect(signOutBtn).toBeDisabled();
    expect(signOutBtn).toHaveAttribute('aria-busy', 'false');
    expect(signOutBtn).toHaveTextContent('Sign Out Now');
  });

  it('disables both buttons and sets aria-busy when logging out', () => {
    render(
      <IdleWarningModal
        isOpen={true}
        remainingSeconds={30}
        isLoggingOut={true}
        onStaySignedIn={vi.fn()}
        onSignOutNow={vi.fn()}
      />
    );

    const stayBtn = screen.getByTestId('idle-stay-btn');
    const signOutBtn = screen.getByTestId('idle-signout-btn');

    expect(stayBtn).toBeDisabled();
    expect(stayBtn).toHaveAttribute('aria-busy', 'false');
    expect(stayBtn).toHaveTextContent('Stay Signed In');

    expect(signOutBtn).toBeDisabled();
    expect(signOutBtn).toHaveAttribute('aria-busy', 'true');
    expect(signOutBtn).toHaveTextContent('Signing out...');
  });
});