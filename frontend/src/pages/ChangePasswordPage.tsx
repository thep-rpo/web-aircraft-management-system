import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Shield,
  X,
} from 'lucide-react';
import { changePassword } from '../api/authApi';
import { extractApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

interface ChangePasswordPageProps {
  mandatory?: boolean;
  onBack: () => void;
  onSuccess: () => void;
  onRequestLogout: () => void;
}

interface RequirementCheck {
  id: string;
  label: string;
  met: boolean;
}

// Matches backend ChangePasswordRequest @Pattern exactly
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])[\x21-\x7E]{8,}$/;

const ASCII_PRINTABLE_REGEX = /^[\x21-\x7E]+$/;

const GRID_BACKGROUND: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(rgba(125,143,63,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(125,143,63,0.045) 1px, transparent 1px)',
  backgroundSize: '40px 40px',
};

export const ChangePasswordPage: React.FC<ChangePasswordPageProps> = ({
  mandatory,
  onBack,
  onSuccess,
  onRequestLogout,
}) => {
  const { user, markPasswordChanged } = useAuth();
  const isMandatory = mandatory ?? Boolean(user?.mustChangePassword);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const checks = useMemo<RequirementCheck[]>(() => {
    const hasMinLength = newPassword.length >= 8;
    const isAsciiOnly =
      newPassword.length > 0 && ASCII_PRINTABLE_REGEX.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasDigit = /\d/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9\s]/.test(newPassword);
    const isDifferent =
      currentPassword.length > 0 &&
      newPassword.length > 0 &&
      newPassword !== currentPassword;
    const matchesConfirmation =
      confirmPassword.length > 0 && newPassword === confirmPassword;

    return [
      { id: 'length', label: 'At least 8 characters', met: hasMinLength },
      {
        id: 'ascii',
        label: 'Latin/ASCII characters only (no spaces)',
        met: isAsciiOnly,
      },
      { id: 'upper', label: 'At least one uppercase letter (A-Z)', met: hasUppercase },
      { id: 'lower', label: 'At least one lowercase letter (a-z)', met: hasLowercase },
      { id: 'digit', label: 'At least one digit (0-9)', met: hasDigit },
      {
        id: 'special',
        label: 'At least one special symbol (e.g. !@#$%)',
        met: hasSpecial,
      },
      {
        id: 'different',
        label: 'Different from the current password',
        met: isDifferent,
      },
      {
        id: 'match',
        label: 'Matches confirmation password',
        met: matchesConfirmation,
      },
    ];
  }, [currentPassword, newPassword, confirmPassword]);

  const allChecksPassed = checks.every((check) => check.met);
  const canSubmit =
    !submitting &&
    currentPassword.length > 0 &&
    allChecksPassed &&
    PASSWORD_REGEX.test(newPassword);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!currentPassword) {
      setErrorMsg('Current password is required.');
      return;
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      setErrorMsg(
        'New password must be at least 8 Latin characters long and include uppercase, lowercase, a digit, and a special character.'
      );
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMsg('New password must be different from the current password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const response = await changePassword({
        currentPassword,
        newPassword,
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg(response.message || 'Password changed successfully.');
      markPasswordChanged();

      if (isMandatory) {
        onSuccess();
      }
    } catch (err) {
      setErrorMsg(
        extractApiErrorMessage(
          err,
          'Failed to change password. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#0a0d09] text-[#d9d6c0] flex flex-col justify-between"
      style={GRID_BACKGROUND}
    >
      <div className="h-1 w-full bg-[repeating-linear-gradient(135deg,#7d8f3f_0,#7d8f3f_10px,#0d110a_10px,#0d110a_20px)]" />

      <div className="max-w-md w-full mx-auto px-4 py-12">
        <div className="mb-6 flex items-center justify-between gap-3">
          {!isMandatory ? (
            <button
              type="button"
              data-testid="change-password-back-btn"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs text-[#8b9479] hover:text-[#ece6c4] transition-colors"
            >
              <ArrowLeft className="w-4 h-4"/>
              Back to System
            </button>
          ) : (
            <span className="text-xs font-mono uppercase tracking-wider text-[#e3a72f]">
              First-Login Security Step
            </span>
          )}

          {isMandatory && (
            <button
              type="button"
              data-testid="logout-btn"
              onClick={onRequestLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#2b3324] bg-[#141a0f] hover:border-[#d9482b] text-xs text-[#b9b69c] hover:text-[#f08a73] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5"/>
              Sign Out
            </button>
          )}
        </div>

        <div className="relative border border-[#2b3324] bg-[#11150e] p-8">
          <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
          <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />

          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-[#2b3324]">
            <div className="p-2.5 bg-[#1a2013] border border-[#7d8f3f]">
              <Shield className="w-6 h-6 text-[#a6b85c]"/>
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-wide uppercase text-[#ece6c4]">
                Change Password
              </h1>
              <p className="text-xs text-[#8b9479]">
                {user?.username
                  ? `Account: ${user.username}`
                  : 'HAF Fleet & Procurement System'}
              </p>
            </div>
          </div>

          {isMandatory && (
            <div
              role="alert"
              data-testid="mandatory-password-banner"
              className="mb-5 p-3 border border-l-4 border-[#e3a72f]/70 border-l-[#e3a72f] bg-[#2a2108]/70 text-[#f0cf82] text-xs flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5"/>
              <span>
                Password change is required before accessing the system. Please
                set a new password to continue.
              </span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              data-testid="change-password-error"
              className="mb-5 p-3 border border-l-4 border-[#d9482b]/70 border-l-[#d9482b] bg-[#3a1510]/60 text-[#f08a73] text-xs flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5"/>
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              data-testid="change-password-success"
              className="mb-5 p-3 border border-l-4 border-[#7d8f3f] border-l-[#8fbf4a] bg-[#1a2013] text-[#c3d47a] text-xs flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#8fbf4a]"/>
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="current-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#b9b69c] mb-2"
              >
                Current Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8b9479] absolute left-3 top-1/2 -translate-y-1/2"/>
                <input
                  id="current-password"
                  data-testid="current-password-input"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Enter current password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#0a0d09] border border-[#2b3324] focus:border-[#a6b85c] focus:outline-none text-sm text-[#ece6c4] font-mono placeholder:text-[#555e47]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={
                    showCurrent
                      ? 'Hide current password'
                      : 'Show current password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b9479] hover:text-[#ece6c4]"
                >
                  {showCurrent ? (
                    <EyeOff className="w-4 h-4"/>
                  ) : (
                    <Eye className="w-4 h-4"/>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#b9b69c] mb-2"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8b9479] absolute left-3 top-1/2 -translate-y-1/2"/>
                <input
                  id="new-password"
                  data-testid="new-password-input"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Enter new password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#0a0d09] border border-[#2b3324] focus:border-[#a6b85c] focus:outline-none text-sm text-[#ece6c4] font-mono placeholder:text-[#555e47]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={
                    showNew ? 'Hide new password' : 'Show new password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b9479] hover:text-[#ece6c4]"
                >
                  {showNew ? (
                    <EyeOff className="w-4 h-4"/>
                  ) : (
                    <Eye className="w-4 h-4"/>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#b9b69c] mb-2"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8b9479] absolute left-3 top-1/2 -translate-y-1/2"/>
                <input
                  id="confirm-password"
                  data-testid="confirm-password-input"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Re-enter new password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#0a0d09] border border-[#2b3324] focus:border-[#a6b85c] focus:outline-none text-sm text-[#ece6c4] font-mono placeholder:text-[#555e47]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm
                      ? 'Hide confirmation password'
                      : 'Show confirmation password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b9479] hover:text-[#ece6c4]"
                >
                  {showConfirm ? (
                    <EyeOff className="w-4 h-4"/>
                  ) : (
                    <Eye className="w-4 h-4"/>
                  )}
                </button>
              </div>
            </div>

            <div
              data-testid="password-checklist"
              className="p-3 border border-[#2b3324] bg-[#0c0f09] space-y-1.5"
            >
              <p className="text-[11px] uppercase tracking-wider text-[#8b9479] mb-2">
                Password Requirements
              </p>
              <ul className="space-y-1">
                {checks.map((check) => (
                  <li
                    key={check.id}
                    className={`flex items-center gap-2 text-xs ${
                      check.met ? 'text-[#8fbf4a]' : 'text-[#8b9479]'
                    }`}
                  >
                    {check.met ? (
                      <Check className="w-3.5 h-3.5 shrink-0"/>
                    ) : (
                      <X className="w-3.5 h-3.5 shrink-0 text-[#555e47]"/>
                    )}
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="submit"
              data-testid="change-password-submit-btn"
              disabled={!canSubmit}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 disabled:cursor-not-allowed text-[#0a0d09] font-bold text-sm tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
            >
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>

      <footer className="py-4 text-center text-xs text-[#555e47] border-t border-[#1c2217]">
        University of West Attica • Team 38 • Restricted Access
      </footer>
    </div>
  );
};