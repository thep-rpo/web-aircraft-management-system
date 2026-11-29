import React, { useEffect, useState } from 'react';
import {
  Shield,
  Wallet,
  Plane,
  FileText,
  Wrench,
  Navigation,
  AlertTriangle,
  LogIn,
  LogOut,
  PlusCircle,
} from 'lucide-react';
import api from '../api/axiosClient';
import type { DashboardSummaryDTO, UserRole } from '../types/dashboard';

interface HomePageProps {
  currentUser: { username: string; role: UserRole } | null;
  onNavigate: (route: string) => void;
  onLogout: () => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  PROCUREMENT_OFFICER: 'Αξιωματικός Προμηθειών',
  FLEET_ENGINEER: 'Μηχανικός Στόλου',
  SQUADRON_COMMANDER: 'Διοικητής Μοίρας',
};

export const HomePage: React.FC<HomePageProps> = ({
  currentUser,
  onNavigate,
  onLogout,
}) => {
  const [data, setData] = useState<DashboardSummaryDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const response = await api.get<DashboardSummaryDTO>('/dashboard/summary');
        setData(response.data);
        setApiError(null);
      } catch {
        setApiError('Εκτός σύνδεσης με το Backend API (Εμφάνιση προεπισκόπησης)');
        setData({
          budget: {
            fiscalYear: 2026,
            initialAmount: 2500000000,
            spentAmount: 1650000000,
            remainingAmount: 850000000,
          },
          fleet: {
            totalAircraft: 42,
            flightReady: 31,
            onMission: 6,
            maintenance: 5,
          },
          activeContractsCount: 3,
          scheduledMissionsCount: 4,
          maintenanceAlertsCount: 2,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const budgetPercentage =
    data?.budget && data.budget.initialAmount > 0
      ? Math.min(
          100,
          Math.round((data.budget.spentAmount / data.budget.initialAmount) * 100)
        )
      : 0;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('el-GR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 2,
    }).format(amount);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => onNavigate('/')}
          >
            <div className="p-2 bg-sky-600 rounded-lg">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">
                HAF Fleet & Procurement
              </h1>
              <p className="text-xs text-slate-400">
                Σύστημα Προμηθειών & Επιχειρησιακής Ετοιμότητας
              </p>
            </div>
          </div>

          {currentUser && (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
              <button
                onClick={() => onNavigate('/')}
                className="text-sky-400 hover:text-sky-300"
              >
                Αρχική
              </button>

              {currentUser.role === 'PROCUREMENT_OFFICER' && (
                <>
                  <button
                    onClick={() => onNavigate('/budget')}
                    className="text-slate-300 hover:text-white"
                  >
                    Προϋπολογισμός
                  </button>
                  <button
                    onClick={() => onNavigate('/catalog')}
                    className="text-slate-300 hover:text-white"
                  >
                    Κατάλογος Μοντέλων
                  </button>
                  <button
                    onClick={() => onNavigate('/contracts')}
                    className="text-slate-300 hover:text-white"
                  >
                    Συμβάσεις
                  </button>
                </>
              )}

              {currentUser.role === 'FLEET_ENGINEER' && (
                <>
                  <button
                    onClick={() => onNavigate('/fleet')}
                    className="text-slate-300 hover:text-white"
                  >
                    Ενεργός Στόλος
                  </button>
                  <button
                    onClick={() => onNavigate('/maintenance')}
                    className="text-slate-300 hover:text-white"
                  >
                    Συντήρηση
                  </button>
                </>
              )}

              {currentUser.role === 'SQUADRON_COMMANDER' && (
                <>
                  <button
                    onClick={() => onNavigate('/fleet')}
                    className="text-slate-300 hover:text-white"
                  >
                    Επισκόπηση Στόλου
                  </button>
                  <button
                    onClick={() => onNavigate('/missions')}
                    className="text-slate-300 hover:text-white"
                  >
                    Πτήσεις & Αποστολές
                  </button>
                </>
              )}
            </nav>
          )}

          <div className="flex items-center gap-4">
            {currentUser ? (
              <>
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-white">
                    {currentUser.username}
                  </p>
                  <span className="inline-block text-xs px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">
                    {ROLE_LABELS[currentUser.role]}
                  </span>
                </div>
                <button
                  data-testid="logout-btn"
                  onClick={onLogout}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-950 hover:text-rose-300 text-sm transition"
                >
                  <LogOut className="w-4 h-4" />
                  Έξοδος
                </button>
              </>
            ) : (
              <button
                data-testid="login-nav-btn"
                onClick={() => onNavigate('/login')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-sm transition"
              >
                <LogIn className="w-4 h-4" />
                Σύνδεση Στελέχους
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {apiError && (
          <div className="mb-6 p-3 rounded-lg bg-amber-950/60 border border-amber-700/60 text-amber-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        {!currentUser ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 md:p-12 text-center max-w-3xl mx-auto mt-8">
            <div className="w-16 h-16 bg-sky-950 border border-sky-800 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Plane className="w-8 h-8 text-sky-400" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-4">
              Πλατφόρμα Διαχείρισης Προμηθειών & Στόλου Μαχητικών
            </h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Ενιαίο πληροφοριακό σύστημα για τον έλεγχο του αμυντικού προϋπολογισμού,
              τις συμβάσεις προμήθειας αεροσκαφών, την τεχνική συντήρηση και τον
              επιχειρησιακό σχεδιασμό αποστολών.
            </p>

            {data && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-left">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="text-xs text-slate-400">Συνολικός Στόλος</p>
                  <p className="text-2xl font-bold text-white mt-1">
                    {data.fleet.totalAircraft} Α/Φ
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="text-xs text-slate-400">Ενεργές Συμβάσεις</p>
                  <p className="text-2xl font-bold text-sky-400 mt-1">
                    {data.activeContractsCount}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="text-xs text-slate-400">Επιχειρησιακή Ετοιμότητα</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">
                    {data.fleet.totalAircraft > 0
                      ? Math.round(
                          (data.fleet.flightReady / data.fleet.totalAircraft) * 100
                        )
                      : 0}
                    %
                  </p>
                </div>
              </div>
            )}

            <button
              onClick={() => onNavigate('/login')}
              className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold transition"
            >
              Είσοδος στο Σύστημα
            </button>
          </div>
        ) : loading || !data ? (
          <div className="text-center py-20 text-slate-400">
            Φόρτωση επιχειρησιακών δεδομένων...
          </div>
        ) : (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-white">
                Κέντρο Ελέγχου — {ROLE_LABELS[currentUser.role]}
              </h2>
              <p className="text-sm text-slate-400">
                Σύνοψη προϋπολογισμού, συμβάσεων και επιχειρησιακής διαθεσιμότητας
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-400">Υπόλοιπο Προϋπολογισμού</span>
                  <Wallet className="w-5 h-5 text-emerald-400" />
                </div>
                {data.budget ? (
                  <>
                    <p
                      data-testid="budget-remaining"
                      className="text-xl font-bold text-white"
                    >
                      {formatCurrency(data.budget.remainingAmount)}
                    </p>
                    <div className="w-full bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          budgetPercentage > 90
                            ? 'bg-rose-500'
                            : budgetPercentage > 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${budgetPercentage}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                      Δαπανήθηκαν {budgetPercentage}% από{' '}
                      {formatCurrency(data.budget.initialAmount)}
                    </p>
                  </>
                ) : (
                  <div>
                    <p className="text-xl font-bold text-slate-300">0,00 €</p>
                    <button
                      onClick={() => onNavigate('/budget')}
                      className="mt-2 text-xs text-sky-400 hover:underline"
                    >
                      + Καταχώρηση Προϋπολογισμού
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-400">Ετοιμότητα Στόλου</span>
                  <Plane className="w-5 h-5 text-sky-400" />
                </div>
                <p className="text-2xl font-bold text-white">
                  {data.fleet.flightReady}{' '}
                  <span className="text-sm font-normal text-slate-400">
                    / {data.fleet.totalAircraft} Flight Ready
                  </span>
                </p>
                <div className="flex gap-3 text-xs mt-3">
                  <span className="text-sky-400">
                    Σε Αποστολή: {data.fleet.onMission}
                  </span>
                  <span className="text-amber-400">
                    Συντήρηση: {data.fleet.maintenance}
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-400">Ενεργές Συμβάσεις</span>
                  <FileText className="w-5 h-5 text-indigo-400" />
                </div>
                <p className="text-2xl font-bold text-white">
                  {data.activeContractsCount}
                </p>
                <p className="text-xs text-slate-400 mt-3">
                  Κατάσταση: Ενεργή - Προς Παράδοση
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-400">Πτήσεις & Ειδοποιήσεις</span>
                  <Navigation className="w-5 h-5 text-amber-400" />
                </div>
                <p className="text-2xl font-bold text-white">
                  {data.scheduledMissionsCount}{' '}
                  <span className="text-sm font-normal text-slate-400">
                    Προγραμματισμένες
                  </span>
                </p>
                <p className="text-xs text-rose-400 mt-3">
                  {data.maintenanceAlertsCount} ειδοποιήσεις ορίου συντήρησης
                </p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <h3 className="text-base font-semibold text-white mb-4">
                Γρήγορες Ενέργειες Ρόλου
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {currentUser.role === 'PROCUREMENT_OFFICER' && (
                  <>
                    <button
                      data-testid="qa-new-budget"
                      onClick={() => onNavigate('/budget')}
                      className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                    >
                      <Wallet className="w-5 h-5 text-emerald-400 shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-white">
                          Καταχώρηση Προϋπολογισμού
                        </p>
                        <p className="text-xs text-slate-400">
                          Ορισμός ετήσιου κονδυλίου (US 1.1)
                        </p>
                      </div>
                    </button>

                    <button
                      data-testid="qa-new-contract"
                      onClick={() => onNavigate('/contracts')}
                      className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                    >
                      <PlusCircle className="w-5 h-5 text-sky-400 shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-white">
                          Νέα Σύμβαση Προμήθειας
                        </p>
                        <p className="text-xs text-slate-400">
                          Δέσμευση κονδυλίου & παραγγελία (US 1.7)
                        </p>
                      </div>
                    </button>

                    <button
                      data-testid="qa-catalog"
                      onClick={() => onNavigate('/catalog')}
                      className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                    >
                      <Plane className="w-5 h-5 text-indigo-400 shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-white">
                          Κατάλογος Αεροσκαφών
                        </p>
                        <p className="text-xs text-slate-400">
                          Προσθήκη & αναζήτηση μοντέλων (US 1.3-1.4)
                        </p>
                      </div>
                    </button>
                  </>
                )}

                {currentUser.role === 'FLEET_ENGINEER' && (
                  <>
                    <button
                      onClick={() => onNavigate('/fleet')}
                      className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                    >
                      <PlusCircle className="w-5 h-5 text-sky-400 shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-white">
                          Ένταξη Αεροσκάφους στον Στόλο
                        </p>
                        <p className="text-xs text-slate-400">
                          Καταχώρηση Serial Number (US 2.1)
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => onNavigate('/maintenance')}
                      className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                    >
                      <Wrench className="w-5 h-5 text-amber-400 shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-white">
                          Καταγραφή Συντήρησης & Status
                        </p>
                        <p className="text-xs text-slate-400">
                          Αναφορές βλαβών & ετοιμότητα (US 2.2, 2.4)
                        </p>
                      </div>
                    </button>
                  </>
                )}

                {currentUser.role === 'SQUADRON_COMMANDER' && (
                  <>
                    <button
                      onClick={() => onNavigate('/missions')}
                      className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                    >
                      <Navigation className="w-5 h-5 text-sky-400 shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-white">
                          Προγραμματισμός Αποστολής
                        </p>
                        <p className="text-xs text-slate-400">
                          Δέσμευση Flight Ready μονάδων (US 3.1-3.2)
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => onNavigate('/missions')}
                      className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition"
                    >
                      <Plane className="w-5 h-5 text-emerald-400 shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-white">
                          Καταγραφή Ωρών Πτήσης
                        </p>
                        <p className="text-xs text-slate-400">
                          Ενημέρωση ωρών & ελέγχου service (US 3.3)
                        </p>
                      </div>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};