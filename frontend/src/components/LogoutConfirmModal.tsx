import { useEffect } from 'react';
import { LogOut, X } from 'lucide-react';

interface LogoutConfirmModalProps {
  isOpen: boolean;
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function LogoutConfirmModal({
  isOpen,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: LogoutConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0d09]/80 backdrop-blur-sm p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        aria-describedby="logout-modal-description"
        data-testid="logout-confirm-modal"
        className="relative w-full max-w-md border border-[#2b3324] bg-[#11150e] p-6 text-[#d9d6c0] shadow-2xl"
      >
        <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
        <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />

        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#2b3324]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#3a1510]/80 border border-[#d9482b]/70 shrink-0">
              <LogOut className="w-5 h-5 text-[#f08a73]" />
            </div>
            <h2
              id="logout-modal-title"
              className="text-base font-bold uppercase tracking-wide text-[#ece6c4]"
            >
              Confirm Sign Out
            </h2>
          </div>

          <button
            type="button"
            data-testid="logout-close-btn"
            aria-label="Close confirmation dialog"
            disabled={isSubmitting}
            onClick={onCancel}
            className="p-1 text-[#8b9479] hover:text-[#ece6c4] disabled:opacity-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p
          id="logout-modal-description"
          className="mt-4 text-sm leading-relaxed text-[#b9b69c]"
        >
          Are you sure you want to sign out? Your active session token will be
          revoked and you will be returned to the login screen.
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            data-testid="logout-cancel-btn"
            autoFocus
            disabled={isSubmitting}
            onClick={onCancel}
            className="px-4 py-2 text-xs sm:text-sm font-medium border border-[#2b3324] bg-[#141a0f] text-[#d9d6c0] hover:border-[#7d8f3f] hover:text-[#ece6c4] disabled:opacity-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
          >
            No, Stay
          </button>

          <button
            type="button"
            data-testid="logout-confirm-btn"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            onClick={onConfirm}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold border border-[#d9482b] bg-[#3a1510] text-[#f08a73] hover:bg-[#d9482b] hover:text-[#0a0d09] disabled:opacity-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {isSubmitting ? 'Signing out...' : 'Yes, Sign Out'}
          </button>
        </div>
      </div>
    </div>
  );
}