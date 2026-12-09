import React, { useEffect, useState } from 'react';
import { UserPlus, Users, Shield, ArrowLeft, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createUser, fetchAvailableRoles, fetchUsers } from '../api/usersApi';
import type { ManagedUser, RoleOption } from '../types/user';

interface UserManagementPageProps {
  onBack: () => void;
}

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])[\x21-\x7E]{8,100}$/;

export const UserManagementPage: React.FC<UserManagementPageProps> = ({ onBack }) => {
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
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md bg-slate-900 border border-red-800/60 rounded-xl p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
          <h2 className="text-lg font-semibold">Μη Εξουσιοδοτημένη Πρόσβαση (403)</h2>
          <p className="text-sm text-slate-400">
            Μόνο οι Διαχειριστές Συστήματος ή Διαχειριστές Ρόλου έχουν δικαίωμα διαχείρισης χρηστών.
          </p>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium"
          >
            Επιστροφή στην Αρχική
          </button>
        </div>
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
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-sky-400 text-sm font-medium mb-1">
              <Shield className="w-4 h-4" />
              <span>
                {isSystemAdmin
                  ? 'System Administrator (US-AUTH-04)'
                  : `Διαχειριστής Ρόλου: ${user?.role} (US-AUTH-03)`}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Διαχείριση Χρηστών & Δικαιωμάτων
            </h1>
          </div>

          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium transition"
          >
            <ArrowLeft className="w-4 h-4" />
            {isRoleAdmin ? 'Συνέχεια στο Σύστημα' : 'Επιστροφή'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Φόρμα Δημιουργίας Χρήστη */}
          <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-xl p-6 h-fit">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="w-5 h-5 text-sky-400" />
              <h2 className="text-lg font-semibold">Δημιουργία Νέου Χρήστη</h2>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-200 text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-sm flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="π.χ. officer_papadopoulos"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-sky-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Προσωρινός Κωδικός Πρόσβασης
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Τουλάχιστον 8 χαρακτήρες (Aa1!)"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-sky-500 text-sm"
                />
                <p className="text-xs text-slate-400 mt-1">
                  ≥8 λατινικοί χαρακτήρες (κεφαλαίο, πεζό, ψηφίο, σύμβολο).
                </p>
              </div>

              {isSystemAdmin && (
                <div className="pt-1">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={grantSystemAdmin}
                      onChange={(e) => {
                        setGrantSystemAdmin(e.target.checked);
                        if (e.target.checked) setGrantRoleAdmin(false);
                      }}
                      className="rounded border-slate-700 bg-slate-950 text-sky-500"
                    />
                    <span>System Administrator (Πλήρης πρόσβαση)</span>
                  </label>
                </div>
              )}

              {!grantSystemAdmin && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Επιχειρησιακός Ρόλος
                  </label>
                  <select
                    value={selectedRoleCode}
                    disabled={!isSystemAdmin}
                    onChange={(e) => setSelectedRoleCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 disabled:opacity-60 text-sm"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.code}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {isSystemAdmin && !grantSystemAdmin && (
                <div>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={grantRoleAdmin}
                      onChange={(e) => setGrantRoleAdmin(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-sky-500"
                    />
                    <span>Διαχειριστής Ρόλου (Role Admin)</span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 font-medium text-sm text-white transition"
              >
                {submitting ? 'Αποθήκευση...' : 'Καταχώρηση Χρήστη'}
              </button>
            </form>
          </div>

          {/* Πίνακας Χρηστών */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-400" />
                <h2 className="text-lg font-semibold">
                  Καταχωρημένοι Χρήστες ({usersList.length})
                </h2>
              </div>
            </div>

            {loading ? (
              <p className="text-sm text-slate-400">Φόρτωση χρηστών...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-3 px-3">Username</th>
                      <th className="py-3 px-3">Ρόλος</th>
                      <th className="py-3 px-3">Επίπεδο</th>
                      <th className="py-3 px-3">Κατάσταση</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-3 font-medium text-slate-100">
                          {u.username}
                        </td>
                        <td className="py-3 px-3 text-slate-300">
                          {u.systemAdmin ? '— (Κεντρικός Διαχειριστής)' : u.roleName || u.roleCode}
                        </td>
                        <td className="py-3 px-3">
                          {u.systemAdmin ? (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-purple-950 text-purple-300 border border-purple-800">
                              System Admin
                            </span>
                          ) : u.roleAdmin ? (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-amber-950 text-amber-300 border border-amber-800">
                              Role Admin
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-300">
                              Χρήστης
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {u.locked ? (
                            <span className="inline-flex items-center gap-1 text-xs text-red-400">
                              <Lock className="w-3.5 h-3.5" /> Κλειδωμένος
                            </span>
                          ) : u.mustChangePassword ? (
                            <span className="text-xs text-amber-400">
                              Αναμονή αλλαγής κωδικού
                            </span>
                          ) : (
                            <span className="text-xs text-emerald-400">Ενεργός</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};