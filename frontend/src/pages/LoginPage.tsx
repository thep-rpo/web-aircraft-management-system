import React, { useState } from 'react';
import axios from 'axios';
import {
  Shield,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertTriangle,
  ArrowLeft,
  LogIn,
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AuthUser } from '../types/auth';

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
  onCancel: () => void;
}

const DEMO_ACCOUNTS = [
  { label: 'SysAdmin', username: 'sysadmin' },
  { label: 'Προμηθειών', username: 'admin_procurement' },
  { label: 'Μηχανικός', username: 'admin_engineer' },
  { label: 'Διοικητής', username: 'admin_commander' },
];

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onCancel,
}) => {
  const { login, sessionNotice, clearSessionNotice } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLockedError, setIsLockedError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLockedError(false);
    clearSessionNotice();

    if (!username.trim() || !password) {
      setErrorMsg('Συμπληρώστε username και password.');
      return;
    }

    try {
      setSubmitting(true);
      const loggedInUser = await login({ username: username.trim(), password });
      onLoginSuccess(loggedInUser);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        const backendMessage = err.response?.data?.message;

        if (status === 423) {
          setIsLockedError(true);
          setErrorMsg(
            backendMessage ||
              'Ο λογαριασμός είναι προσωρινά κλειδωμένος λόγω πολλαπλών αποτυχημένων προσπαθειών.'
          );
        } else if (status === 401) {
          setErrorMsg(backendMessage || 'Λανθασμένο username ή password.');
        } else {
          setErrorMsg('Αδυναμία επικοινωνίας με τον διακομιστή αυθεντικοποίησης.');
        }
      } else {
        setErrorMsg('Προέκυψε απρόσμενο σφάλμα κατά τη σύνδεση.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#0a0d09] text-[#d9d6c0] flex flex-col justify-between"
      style={{
        backgroundImage:
          'linear-gradient(rgba(125,143,63,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(125,143,63,0.045) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    >
      <div className="h-1 w-full bg-[repeating-linear-gradient(135deg,#7d8f3f_0,#7d8f3f_10px,#0d110a_10px,#0d110a_20px)]" />

      <div className="max-w-md w-full mx-auto px-4 py-12">
        <button
          type="button"
          onClick={onCancel}
          className="mb-6 inline-flex items-center gap-2 text-xs text-[#8b9479] hover:text-[#ece6c4] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Επιστροφή στην Αρχική Οθόνη
        </button>

        <div className="relative border border-[#2b3324] bg-[#11150e] p-8">
          <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
          <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />

          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-[#2b3324]">
            <div className="p-2.5 bg-[#1a2013] border border-[#7d8f3f]">
              <Shield className="w-6 h-6 text-[#a6b85c]" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-wide uppercase text-[#ece6c4]">
                Πύλη Εισόδου Στελεχών
              </h1>
              <p className="text-xs text-[#8b9479]">
                HAF Fleet & Procurement System
              </p>
            </div>
          </div>

          {sessionNotice && !errorMsg && (
            <div
              role="status"
              data-testid="session-notice"
              className="mb-5 p-3 border border-l-4 border-[#7d8f3f] border-l-[#a6b85c] bg-[#1a2013]/80 text-[#c3d47a] text-xs flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#a6b85c]" />
              <span>{sessionNotice}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              data-testid="login-error"
              className={`mb-5 p-3 border border-l-4 text-xs flex items-start gap-2.5 ${
                isLockedError
                  ? 'border-[#d9482b]/70 border-l-[#d9482b] bg-[#3a1510]/60 text-[#f08a73]'
                  : 'border-[#e3a72f]/70 border-l-[#e3a72f] bg-[#2a2108]/70 text-[#f0cf82]'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="username"
                className="block text-xs font-semibold uppercase tracking-wider text-[#b9b69c] mb-2"
              >
                Όνομα Χρήστη (Username)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8b9479] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="username"
                  data-testid="username-input"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="π.χ. admin_procurement"
                  className="w-full pl-10 pr-3 py-2.5 bg-[#0a0d09] border border-[#2b3324] focus:border-[#a6b85c] focus:outline-none text-sm text-[#ece6c4] font-mono placeholder:text-[#555e47]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#b9b69c] mb-2"
              >
                Κωδικός Πρόσβασης (Password)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8b9479] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  data-testid="password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#0a0d09] border border-[#2b3324] focus:border-[#a6b85c] focus:outline-none text-sm text-[#ece6c4] font-mono placeholder:text-[#555e47]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Απόκρυψη κωδικού' : 'Εμφάνιση κωδικού'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b9479] hover:text-[#ece6c4]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="login-submit-btn"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 text-[#0a0d09] font-bold text-sm tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
            >
              <LogIn className="w-4 h-4" />
              {submitting ? 'Επαλήθευση στοιχείων...' : 'Σύνδεση στο Σύστημα'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#2b3324]">
            <p className="text-[11px] uppercase tracking-wider text-[#8b9479] mb-2">
              Γρήγορη συμπλήρωση (Dev Accounts — password: password)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword('password');
                    setErrorMsg(null);
                  }}
                  className="px-2.5 py-1.5 text-left text-xs border border-[#2b3324] bg-[#0c0f09] hover:border-[#7d8f3f] text-[#b9b69c] hover:text-[#ece6c4] font-mono transition-colors"
                >
                  <span className="block text-[10px] font-sans text-[#8b9479]">
                    {acc.label}
                  </span>
                  {acc.username}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="py-4 text-center text-xs text-[#555e47] border-t border-[#1c2217]">
        Πανεπιστήμιο Δυτικής Αττικής • Ομάδα 38 • Διαβαθμισμένη Πρόσβαση
      </footer>
    </div>
  );
};
