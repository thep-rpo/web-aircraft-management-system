import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  Users,
  Shield,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Lock,
  KeyRound,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createUser, fetchAvailableRoles, fetchUsers } from '../api/usersApi';
import type { ManagedUser, RoleOption } from '../types/users';

interface UserManagementPageProps {
  onBack: () => void;
  onChangePassword?: () => void;
  onRequestLogout?: () => void;
}

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])[\x21-\x7E]{8,100}$/;

/** Πάνελ με αιχμηρές γωνίες και "γωνιακά σημάδια στόχευσης" (ίδιο με HomePage). */
const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div className={`relative border border-[#2b3324] bg-[#11150e] ${className}`}>
    <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
    <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />
    {children}
  </div>
);

const GRID_BACKGROUND: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(rgba(125,143,63,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(125,143,63,0.045) 1px, transparent 1px)',
  backgroundSize: '40px 40px',
};

export const UserManagementPage: React.FC<UserManagementPageProps> = ({
  onBack,
  onChangePassword,
  onRequestLogout,
}) => {
  const { user } = useAuth();

  const isSystemAdmin = Boolean(user?.isSystemAdmin);
  const isRoleAdmin = Boolean(user?.isRoleAdmin);

  const [usersList, setUsersList] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRoleCode, setSelectedRoleCode] = useState<string>(user?.role ?? '');
  const [grantRoleAdmin, setGrantRoleAdmin] = useState<boolean>(false);
  const [grantSystemAdmin, setGrantSystemAdmin] = useState<boolean>(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [fetchedUsers, fetchedRoles] = await Promise.all([
        fetchUsers(),
        fetchAvailableRoles(),
      ]);
      setUsersList(fetchedUsers);
      setRoles(fetchedRoles);

      if (isSystemAdmin && fetchedRoles.length > 0 && !selectedRoleCode) {
        setSelectedRoleCode(fetchedRoles[0].code);
      } else if (isRoleAdmin && user?.role) {
        setSelectedRoleCode(user.role);
      }
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || 'Αποτυχία φόρτωσης χρηστών και ρόλων.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isSystemAdmin && !isRoleAdmin) {
    return (
      <div
        className="min-h-screen bg-[#0a0d09] text-[#d9d6c0] flex items-center justify-center p-6"
        style={GRID_BACKGROUND}
      >
        <Panel className="max-w-md border-[#d9482b]/60 p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-[#3a1510]/60 border border-[#d9482b] flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6 text-[#f08a73]" />
          </div>
          <h2 className="text-lg font-bold text-[#ece6c4]">
            Μη Εξουσιοδοτημένη Πρόσβαση (403)
          </h2>
          <p className="text-sm text-[#8b9479]">
            Μόνο οι Διαχειριστές Συστήματος ή Διαχειριστές Ρόλου έχουν δικαίωμα διαχείρισης χρηστών.
          </p>
          <button
            onClick={onBack}
            className="px-4 py-2 border border-[#2b3324] bg-[#141a0f] hover:bg-[#1a2013] hover:border-[#7d8f3f] text-[#ece6c4] text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
          >
            Επιστροφή στην Αρχική
          </button>
        </Panel>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3 || trimmedUsername.length > 50) {
      setErrorMsg('Το username πρέπει να έχει από 3 έως 50 χαρακτήρες.');
      return;
    }

    if (!PASSWORD_REGEX.test(password)) {
      setErrorMsg(
        'Ο κωδικός πρέπει να έχει ≥8 λατινικούς χαρακτήρες και να περιέχει κεφαλαίο, πεζό, ψηφίο και σύμβολο.'
      );
      return;
    }

    if (!grantSystemAdmin && !selectedRoleCode) {
      setErrorMsg('Παρακαλώ επιλέξτε ρόλο χρήστη.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createUser({
        username: trimmedUsername,
        password,
        roleCode: grantSystemAdmin ? null : selectedRoleCode,
        roleAdmin: isSystemAdmin && !grantSystemAdmin ? grantRoleAdmin : false,
        systemAdmin: isSystemAdmin ? grantSystemAdmin : false,
      });

      setSuccessMsg(`Ο χρήστης "${created.username}" δημιουργήθηκε επιτυχώς.`);
      setUsername('');
      setPassword('');
      setGrantRoleAdmin(false);
      setGrantSystemAdmin(false);
      await loadData();
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || 'Σφάλμα κατά τη δημιουργία του χρήστη.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0d09] text-[#d9d6c0]" style={GRID_BACKGROUND}>
      {/* Sticky Header (ίδιο με HomePage) */}
      <header className="sticky top-0 z-10 border-b border-[#2b3324] bg-[#0d110a]/95 backdrop-blur">
        {/* λωρίδα ταυτότητας */}
        <div className="h-1 w-full bg-[repeating-linear-gradient(135deg,#7d8f3f_0,#7d8f3f_10px,#0d110a_10px,#0d110a_20px)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div className="p-2 bg-[#1a2013] border border-[#7d8f3f] shrink-0">
              <Shield className="w-5 h-5 text-[#a6b85c]" />
            </div>
            <div>
              <span className="font-bold text-sm lg:text-base tracking-wide uppercase text-[#ece6c4] whitespace-nowrap leading-tight block">
                HAF Fleet & Procurement
              </span>
              <p className="text-[11px] text-[#8b9479] whitespace-nowrap leading-tight mt-0.5">
                {isSystemAdmin
                  ? 'System Administrator'
                  : `Διαχειριστής Ρόλου: ${user?.role}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user?.username && (
              <div className="text-right hidden sm:block">
                <p className="text-xs lg:text-sm font-semibold text-[#ece6c4] font-mono whitespace-nowrap">
                  {user.username}
                </p>
                <span className="inline-block text-[11px] px-2 py-0.5 bg-[#1a2013] text-[#c9b97a] border border-[#4a5530] whitespace-nowrap">
                  {isSystemAdmin ? 'System Admin' : user.role}
                </span>
              </div>
            )}

            {(!isSystemAdmin || !onRequestLogout) && (
              <button
                onClick={onBack}
                className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#2b3324] bg-[#141a0f] hover:bg-[#1a2013] hover:border-[#7d8f3f] text-[#ece6c4] text-xs lg:text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
              >
                <ArrowLeft className="w-4 h-4 text-[#a6b85c]" />
                {isRoleAdmin ? 'Συνέχεια στο Σύστημα' : 'Επιστροφή'}
              </button>
            )}

            {(!isSystemAdmin || !onRequestLogout) && (
              <button
                onClick={onBack}
                className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#2b3324] bg-[#141a0f] hover:bg-[#1a2013] hover:border-[#7d8f3f] text-[#ece6c4] text-xs lg:text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
              >
                <ArrowLeft className="w-4 h-4 text-[#a6b85c]" />
                {isRoleAdmin ? 'Συνέχεια στο Σύστημα' : 'Επιστροφή'}
              </button>
            )}

            {onChangePassword && (
              <button
                type="button"
                data-testid="change-password-nav-btn"
                onClick={onChangePassword}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#2b3324] bg-[#141a0f] hover:border-[#7d8f3f] hover:text-[#ece6c4] text-xs lg:text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
              >
                <KeyRound className="w-4 h-4 shrink-0 text-[#a6b85c]" />
                Change Password
              </button>
            )}

            {onRequestLogout && (
              <button
                type="button"
                data-testid="logout-btn"
                onClick={onRequestLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#2b3324] bg-[#141a0f] hover:bg-[#3a1510] hover:border-[#d9482b] hover:text-[#f08a73] text-xs lg:text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d9482b]"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                Sign Out
              </button>
            )}

          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Επικεφαλίδα Ενότητας */}
        <div className="border-l-4 border-[#a6b85c] pl-4">
          <h1 className="text-2xl font-bold text-[#ece6c4] tracking-tight">
            Διαχείριση Χρηστών & Δικαιωμάτων
          </h1>
          <p className="text-sm text-[#8b9479]">
            Καταχώρηση στελεχών, ανάθεση επιχειρησιακών ρόλων και έλεγχος πρόσβασης
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Φόρμα Δημιουργίας Χρήστη */}
          <Panel className="lg:col-span-1 p-6 h-fit">
            <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-[#2b3324]">
              <UserPlus className="w-5 h-5 text-[#a6b85c]" />
              <h2 className="text-base font-semibold text-[#ece6c4]">
                Δημιουργία Νέου Χρήστη
              </h2>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 border border-[#d9482b]/60 border-l-4 border-l-[#d9482b] bg-[#3a1510]/60 text-[#f08a73] text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#d9482b]" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 border border-[#7d8f3f] border-l-4 border-l-[#8fbf4a] bg-[#1a2013] text-[#c3d47a] text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#8fbf4a]" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#b9b69c] uppercase tracking-wider mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="π.χ. officer_papadopoulos"
                  className="w-full px-3 py-2 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] placeholder-[#5c644e] font-mono text-sm focus:outline-none focus:border-[#a6b85c] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#b9b69c] uppercase tracking-wider mb-1.5">
                  Προσωρινός Κωδικός Πρόσβασης
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Τουλάχιστον 8 χαρακτήρες (Aa1!)"
                  className="w-full px-3 py-2 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] placeholder-[#5c644e] font-mono text-sm focus:outline-none focus:border-[#a6b85c] transition-colors"
                />
                <p className="text-[11px] text-[#8b9479] mt-1.5">
                  ≥8 λατινικοί χαρακτήρες (κεφαλαίο, πεζό, ψηφίο, σύμβολο).
                </p>
              </div>

              {isSystemAdmin && (
                <div className="pt-1">
                  <label className="inline-flex items-center gap-2.5 text-sm text-[#d9d6c0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={grantSystemAdmin}
                      onChange={(e) => {
                        setGrantSystemAdmin(e.target.checked);
                        if (e.target.checked) setGrantRoleAdmin(false);
                      }}
                      className="h-4 w-4 border-[#4a5530] bg-[#0c0f09] accent-[#7d8f3f]"
                    />
                    <span>System Administrator (Πλήρης πρόσβαση)</span>
                  </label>
                </div>
              )}

              {!grantSystemAdmin && (
                <div>
                  <label className="block text-xs font-medium text-[#b9b69c] uppercase tracking-wider mb-1.5">
                    Επιχειρησιακός Ρόλος
                  </label>
                  <select
                    value={selectedRoleCode}
                    disabled={!isSystemAdmin}
                    onChange={(e) => setSelectedRoleCode(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] disabled:opacity-60 text-sm focus:outline-none focus:border-[#a6b85c] transition-colors"
                  >
                    {roles.map((r) => (
                      <option
                        key={r.id}
                        value={r.code}
                        className="bg-[#11150e] text-[#ece6c4]"
                      >
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {isSystemAdmin && !grantSystemAdmin && (
                <div>
                  <label className="inline-flex items-center gap-2.5 text-sm text-[#d9d6c0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={grantRoleAdmin}
                      onChange={(e) => setGrantRoleAdmin(e.target.checked)}
                      className="h-4 w-4 border-[#4a5530] bg-[#0c0f09] accent-[#7d8f3f]"
                    />
                    <span>Διαχειριστής Ρόλου (Role Admin)</span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 font-bold text-sm tracking-wide text-[#0a0d09] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
              >
                {submitting ? 'Αποθήκευση...' : 'Καταχώρηση Χρήστη'}
              </button>
            </form>
          </Panel>

          {/* Πίνακας Χρηστών */}
          <Panel className="lg:col-span-2 p-6">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#2b3324]">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[#a6b85c]" />
                <h2 className="text-base font-semibold text-[#ece6c4]">
                  Καταχωρημένοι Χρήστες ({usersList.length})
                </h2>
              </div>
              <span className="text-xs font-mono text-[#8b9479] hidden sm:inline">
                ACTIVE REGISTRY
              </span>
            </div>

            {loading ? (
              <p className="text-sm text-[#8b9479] font-mono py-6 text-center">
                Φόρτωση χρηστών...
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#2b3324] bg-[#0c0f09] text-[11px] uppercase tracking-wider text-[#8b9479]">
                      <th className="py-3 px-3">Username</th>
                      <th className="py-3 px-3">Ρόλος</th>
                      <th className="py-3 px-3">Επίπεδο</th>
                      <th className="py-3 px-3">Κατάσταση</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2b3324]/70">
                    {usersList.map((u) => (
                      <tr
                        key={u.id}
                        className="hover:bg-[#1a2013]/60 transition-colors"
                      >
                        <td className="py-3 px-3 font-medium font-mono text-[#ece6c4]">
                          {u.username}
                        </td>
                        <td className="py-3 px-3 text-[#d9d6c0]">
                          {u.systemAdmin
                            ? 'Κεντρικός Διαχειριστής'
                            : u.roleName || u.roleCode}
                        </td>
                        <td className="py-3 px-3">
                          {u.systemAdmin ? (
                            <span className="px-2 py-0.5 text-xs font-mono bg-[#1f2630] text-[#7f9bb0] border border-[#455a6e]">
                              System Admin
                            </span>
                          ) : u.roleAdmin ? (
                            <span className="px-2 py-0.5 text-xs font-mono bg-[#2a2108] text-[#c9b97a] border border-[#6e5d2c]">
                              Role Admin
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-xs font-mono bg-[#0c0f09] text-[#8b9479] border border-[#2b3324]">
                              Χρήστης
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {u.locked ? (
                            <span className="inline-flex items-center gap-1 text-xs text-[#f08a73]">
                              <Lock className="w-3.5 h-3.5 text-[#d9482b]" /> Κλειδωμένος
                            </span>
                          ) : u.mustChangePassword ? (
                            <span className="text-xs text-[#e3a72f]">
                              Αναμονή αλλαγής κωδικού
                            </span>
                          ) : (
                            <span className="text-xs text-[#8fbf4a]">Ενεργός</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      </main>
    </div>
  );
};