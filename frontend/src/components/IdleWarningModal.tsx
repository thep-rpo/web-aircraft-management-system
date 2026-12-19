import { AlertTriangle, Clock, LogOut, RefreshCw } from 'lucide-react';

interface IdleWarningModalProps {
  isOpen: boolean;
  remainingSeconds: number;
  isExtending?: boolean;
  isLoggingOut?: boolean;
  errorMsg?: string | null;
  onStaySignedIn: () => void;
  onSignOutNow: () => void;
}

function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function IdleWarningModal({
  isOpen,
  remainingSeconds,
  isExtending = false,
  isLoggingOut = false,
  errorMsg = null,
  onStaySignedIn,
  onSignOutNow,
}: IdleWarningModalProps) {
  if (!isOpen) {
    return null;
  }

  const isBusy = isExtending || isLoggingOut;
  const isUrgent = remainingSeconds <= 15;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0d09]/80 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="idle-modal-title"
        aria-describedby="idle-modal-description"
        data-testid="idle-warning-modal"
        className="relative w-full max-w-md border border-[#2b3324] bg-[#11150e] p-6 text-[#d9d6c0] shadow-2xl"
      >
        <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
        <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />

        <div className="flex items-center gap-3 pb-4 border-b border-[#2b3324]">
          <div
            className={`p-2 border shrink-0 ${
              isUrgent
                ? 'bg-[#3a1510]/80 border-[#d9482b]/70'
                : 'bg-[#2a2108]/80 border-[#e3a72f]/70'
            }`}
          >
            <Clock
              className={`w-5 h-5 ${
                isUrgent ? 'text-[#f08a73]' : 'text-[#f0cf82]'
              }`}
            />
          </div>
          <h2
            id="idle-modal-title"
            className="text-base font-bold uppercase tracking-wide text-[#ece6c4]"
          >
            Session Timeout Warning
          </h2>
        </div>

        <p
          id="idle-modal-description"
          className="mt-4 text-sm leading-relaxed text-[#b9b69c]"
        >
          You have been inactive for an extended period. Your session will end
          automatically when the timer reaches zero unless you choose to stay
          signed in.
        </p>

        <div
          className={`mt-4 flex items-center justify-between px-4 py-3 border bg-[#0c0f09] ${
            isUrgent ? 'border-[#d9482b]/70' : 'border-[#2b3324]'
          }`}
        >
          <span className="text-xs uppercase tracking-wider text-[#8b9479]">
            Auto Sign Out In
          </span>
          <span
            data-testid="idle-countdown"
            role="timer"
            aria-live="off"
            className={`font-mono text-xl font-bold tabular-nums ${
              isUrgent ? 'text-[#f08a73]' : 'text-[#f0cf82]'
            }`}
          >
            {formatCountdown(remainingSeconds)}
          </span>
        </div>

        {errorMsg && (
          <div
            role="alert"
            data-testid="idle-warning-error"
            className="mt-4 p-3 border border-l-4 border-[#d9482b]/70 border-l-[#d9482b] bg-[#3a1510]/60 text-[#f08a73] text-xs flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            data-testid="idle-signout-btn"
            disabled={isBusy}
            aria-busy={isLoggingOut}
            onClick={onSignOutNow}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium border border-[#d9482b]/80 bg-[#3a1510] text-[#f08a73] hover:bg-[#d9482b] hover:text-[#0a0d09] disabled:opacity-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {isLoggingOut ? 'Signing out...' : 'Sign Out Now'}
          </button>

          <button
            type="button"
            data-testid="idle-stay-btn"
            autoFocus
            disabled={isBusy}
            aria-busy={isExtending}
            onClick={onStaySignedIn}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 text-[#0a0d09] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${isExtending ? 'animate-spin' : ''}`}
            />
            {isExtending ? 'Extending...' : 'Stay Signed In'}
          </button>
        </div>
      </div>
    </div>
  );
}