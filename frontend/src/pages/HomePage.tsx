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
  BarChart3,
  KeyRound,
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

/** Πάνελ με αιχμηρές γωνίες και "γωνιακά σημάδια στόχευσης". */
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

const ACTION_TILE =
  'group relative flex items-center gap-4 p-4 border border-[#2b3324] border-l-4 border-l-[#7d8f3f] bg-[#0c0f09] hover:bg-[#1a2013] hover:border-l-[#a6b85c] text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]';

const NAV_BTN =
  'whitespace-nowrap py-5 -mb-px border-b-2 border-transparent text-[#8b9479] hover:text-[#ece6c4] hover:border-[#7d8f3f] transition-colors focus:outline-none focus-visible:text-[#ece6c4]';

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

  const canViewBudget =
    currentUser?.role === 'PROCUREMENT_OFFICER' ||
    (currentUser?.role as string) === 'SYSTEM_ADMIN';

  return (
    <div
      className="min-h-screen bg-[#0a0d09] text-[#d9d6c0]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(125,143,63,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(125,143,63,0.045) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    >
      <header className="sticky top-0 z-10 border-b border-[#2b3324] bg-[#0d110a]/95 backdrop-blur">
        {/* λωρίδα ταυτότητας */}
        <div className="h-1 w-full bg-[repeating-linear-gradient(135deg,#7d8f3f_0,#7d8f3f_10px,#0d110a_10px,#0d110a_20px)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-4">
          {/* Αριστερά: Λογότυπο & Τίτλος */}
          <div
            className="flex items-center gap-3 cursor-pointer shrink-0"
            onClick={() => onNavigate('/')}
          >
            <div className="p-2 bg-[#1a2013] border border-[#7d8f3f] shrink-0">
              <Shield className="w-5 h-5 text-[#a6b85c]" />
            </div>
            <div>
              <h1 className="font-bold text-sm lg:text-base tracking-wide uppercase text-[#ece6c4] whitespace-nowrap leading-tight">
                HAF Fleet & Procurement
              </h1>
              <p className="hidden xl:block text-[11px] text-[#8b9479] whitespace-nowrap leading-tight mt-0.5">
                Σύστημα Προμηθειών & Επιχειρησιακής Ετοιμότητας
              </p>
            </div>
          </div>

          {/* Κέντρο: Μενού Πλοήγησης */}
          {currentUser && (
            <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-xs xl:text-sm font-medium tracking-wide">
              <button
                onClick={() => onNavigate('/')}
                className="whitespace-nowrap py-5 -mb-px border-b-2 border-[#a6b85c] text-[#a6b85c] hover:text-[#c3d47a]"
              >
                Αρχική
              </button>

              {canViewBudget && (
                <button onClick={() => onNavigate('/budgets')} className={NAV_BTN}>
                  Επισκόπηση Προϋπολογισμού
                </button>
              )}

              {currentUser.role === 'PROCUREMENT_OFFICER' && (
                <>
                  <button onClick={() => onNavigate('/budget')} className={NAV_BTN}>
                    Νέος Προϋπολογισμός
                  </button>
                  <button onClick={() => onNavigate('/catalog')} className={NAV_BTN}>
                    Κατάλογος
                  </button>
                  <button onClick={() => onNavigate('/contracts')} className={NAV_BTN}>
                    Συμβάσεις
                  </button>
                </>
              )}

              {currentUser.role === 'FLEET_ENGINEER' && (
                <>
                  <button onClick={() => onNavigate('/fleet')} className={NAV_BTN}>
                    Ενεργός Στόλος
                  </button>
                  <button onClick={() => onNavigate('/maintenance')} className={NAV_BTN}>
                    Συντήρηση
                  </button>
                </>
              )}

              {currentUser.role === 'SQUADRON_COMMANDER' && (
                <>
                  <button onClick={() => onNavigate('/fleet')} className={NAV_BTN}>
                    Επισκόπηση Στόλου
                  </button>
                  <button onClick={() => onNavigate('/missions')} className={NAV_BTN}>
                    Πτήσεις & Αποστολές
                  </button>
                </>
              )}
            </nav>
          )}

          {/* Δεξιά: Χρήστης, Ρόλος & Έξοδος */}
          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <>
                <div className="text-right hidden sm:block">
                  <p className="text-xs lg:text-sm font-semibold text-[#ece6c4] font-mono whitespace-nowrap">
                    {currentUser.username}
                  </p>
                  <span className="inline-block text-[11px] px-2 py-0.5 bg-[#1a2013] text-[#c9b97a] border border-[#4a5530] whitespace-nowrap">
                    {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="change-password-nav-btn"
                  onClick={() => onNavigate('/change-password')}
                  className="flex items-center gap-1.5 px-3 py-2 border border-[#2b3324] bg-[#141a0f] hover:border-[#7d8f3f] hover:text-[#ece6c4] text-xs lg:text-sm whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
                >
                  <KeyRound className="w-4 h-4 shrink-0 text-[#a6b85c]" />
                  Change Password
                </button>
                <button
                  data-testid="logout-btn"
                  onClick={onLogout}
                  className="flex items-center gap-1.5 px-3 py-2 border border-[#2b3324] bg-[#141a0f] hover:bg-[#3a1510] hover:border-[#d9482b] hover:text-[#f08a73] text-xs lg:text-sm whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d9482b]"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  Έξοδος
                </button>
              </>
            ) : (
              <button
                data-testid="login-nav-btn"
                onClick={() => onNavigate('/login')}
                className="flex items-center gap-2 px-4 py-2 bg-[#7d8f3f] hover:bg-[#93a64a] text-[#0a0d09] font-bold text-sm tracking-wide whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                Σύνδεση Στελέχους
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {apiError && (
          <div className="mb-6 p-3 border border-[#e3a72f]/60 border-l-4 border-l-[#e3a72f] bg-[#2a2108]/70 text-[#f0cf82] text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#e3a72f] shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        {!currentUser ? (
          <Panel className="p-8 md:p-12 text-center max-w-3xl mx-auto mt-8">
            <div className="w-16 h-16 bg-[#1a2013] border border-[#7d8f3f] flex items-center justify-center mx-auto mb-6">
              <Plane className="w-8 h-8 text-[#a6b85c]" />
            </div>
            <h2 className="text-3xl font-bold text-[#ece6c4] mb-4 tracking-tight">
              Πλατφόρμα Διαχείρισης Προμηθειών & Στόλου Μαχητικών
            </h2>
            <p className="text-[#8b9479] mb-8 leading-relaxed">
              Ενιαίο πληροφοριακό σύστημα για τον έλεγχο του αμυντικού προϋπολογισμού,
              τις συμβάσεις προμήθειας αεροσκαφών, την τεχνική συντήρηση και τον
              επιχειρησιακό σχεδιασμό αποστολών.
            </p>

            {data && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-left">
                <div className="p-4 bg-[#0c0f09] border border-[#2b3324] border-t-2 border-t-[#7d8f3f]">
                  <p className="text-xs text-[#8b9479]">Συνολικός Στόλος</p>
                  <p className="text-2xl font-bold text-[#ece6c4] mt-1 font-mono">
                    {data.fleet.totalAircraft} Α/Φ
                  </p>
                </div>
                <div className="p-4 bg-[#0c0f09] border border-[#2b3324] border-t-2 border-t-[#7d8f3f]">
                  <p className="text-xs text-[#8b9479]">Ενεργές Συμβάσεις</p>
                  <p className="text-2xl font-bold text-[#c9b97a] mt-1 font-mono">
                    {data.activeContractsCount}
                  </p>
                </div>
                <div className="p-4 bg-[#0c0f09] border border-[#2b3324] border-t-2 border-t-[#7d8f3f]">
                  <p className="text-xs text-[#8b9479]">Επιχειρησιακή Ετοιμότητα</p>
                  <p className="text-2xl font-bold text-[#8fbf4a] mt-1 font-mono">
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
              className="px-8 py-3 bg-[#7d8f3f] hover:bg-[#93a64a] text-[#0a0d09] font-bold tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
            >
              Είσοδος στο Σύστημα
            </button>
          </Panel>
        ) : loading || !data ? (
          <div className="text-center py-20 text-[#8b9479] font-mono">
            Φόρτωση επιχειρησιακών δεδομένων...
          </div>
        ) : (
          <div className="space-y-8">
            <div className="border-l-4 border-[#a6b85c] pl-4">
              <h2 className="text-2xl font-bold text-[#ece6c4] tracking-tight">
                Κέντρο Ελέγχου — {ROLE_LABELS[currentUser.role] ?? currentUser.role}
              </h2>
              <p className="text-sm text-[#8b9479]">
                Σύνοψη προϋπολογισμού, συμβάσεων και επιχειρησιακής διαθεσιμότητας
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <Panel className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-[#8b9479]">Υπόλοιπο Προϋπολογισμού</span>
                  <Wallet className="w-5 h-5 text-[#8fbf4a]" />
                </div>
                {data.budget ? (
                  <>
                    <p
                      data-testid="budget-remaining"
                      className="text-xl font-bold text-[#ece6c4] font-mono"
                    >
                      {formatCurrency(data.budget.remainingAmount)}
                    </p>
                    <div className="relative w-full bg-[#0a0d09] border border-[#2b3324] h-3 mt-3 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          budgetPercentage > 90
                            ? 'bg-[#d9482b]'
                            : budgetPercentage > 70
                            ? 'bg-[#e3a72f]'
                            : 'bg-[#7d8f3f]'
                        }`}
                        style={{ width: `${budgetPercentage}%` }}
                      />
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(90deg, transparent 0, transparent calc(10% - 1px), #0a0d09 calc(10% - 1px), #0a0d09 10%)',
                        }}
                      />
                    </div>
                    <p className="text-xs text-[#8b9479] mt-2">
                      Δαπανήθηκαν {budgetPercentage}% από{' '}
                      {formatCurrency(data.budget.initialAmount)}
                    </p>
                    {canViewBudget && (
                      <button
                        onClick={() => onNavigate('/budgets')}
                        className="mt-2 text-xs text-[#a6b85c] hover:underline"
                      >
                        Αναλυτική Επισκόπηση & Audit Log →
                      </button>
                    )}
                  </>
                ) : (
                  <div>
                    <p className="text-xl font-bold text-[#b9b69c] font-mono">0,00 €</p>
                    <button
                      onClick={() => onNavigate('/budget')}
                      className="mt-2 text-xs text-[#c9b97a] hover:underline"
                    >
                      + Καταχώρηση Προϋπολογισμού
                    </button>
                  </div>
                )}
              </Panel>

              <Panel className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-[#8b9479]">Ετοιμότητα Στόλου</span>
                  <Plane className="w-5 h-5 text-[#c9b97a]" />
                </div>
                <p className="text-2xl font-bold text-[#ece6c4] font-mono">
                  {data.fleet.flightReady}{' '}
                  <span className="text-sm font-normal text-[#8b9479] font-sans">
                    / {data.fleet.totalAircraft} Flight Ready
                  </span>
                </p>
                <div className="flex gap-3 text-xs mt-3">
                  <span className="text-[#c9b97a]">
                    Σε Αποστολή: {data.fleet.onMission}
                  </span>
                  <span className="text-[#e3a72f]">
                    Συντήρηση: {data.fleet.maintenance}
                  </span>
                </div>
              </Panel>

              <Panel className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-[#8b9479]">Ενεργές Συμβάσεις</span>
                  <FileText className="w-5 h-5 text-[#7f9bb0]" />
                </div>
                <p className="text-2xl font-bold text-[#ece6c4] font-mono">
                  {data.activeContractsCount}
                </p>
                <p className="text-xs text-[#8b9479] mt-3">
                  Κατάσταση: Ενεργή - Προς Παράδοση
                </p>
              </Panel>

              <Panel className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-[#8b9479]">Πτήσεις & Ειδοποιήσεις</span>
                  <Navigation className="w-5 h-5 text-[#e3a72f]" />
                </div>
                <p className="text-2xl font-bold text-[#ece6c4] font-mono">
                  {data.scheduledMissionsCount}{' '}
                  <span className="text-sm font-normal text-[#8b9479] font-sans">
                    Προγραμματισμένες
                  </span>
                </p>
                <p className="text-xs text-[#f08a73] mt-3">
                  {data.maintenanceAlertsCount} ειδοποιήσεις ορίου συντήρησης
                </p>
              </Panel>
            </div>

            <Panel className="p-6">
              <h3 className="text-base font-semibold text-[#ece6c4] mb-4 pb-3 border-b border-[#2b3324]">
                Γρήγορες Ενέργειες Ρόλου
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {canViewBudget && (
                  <button
                    data-testid="qa-view-budget"
                    onClick={() => onNavigate('/budgets')}
                    className={ACTION_TILE}
                  >
                    <BarChart3 className="w-5 h-5 text-[#a6b85c] shrink-0" />
                    <div>
                      <p className="font-medium text-sm text-[#ece6c4]">
                        Επισκόπηση Προϋπολογισμού
                      </p>
                      <p className="text-xs text-[#8b9479]">
                        Υπόλοιπα, δεσμεύσεις & ιστορικό (US 1.2)
                      </p>
                    </div>
                  </button>
                )}

                {currentUser.role === 'PROCUREMENT_OFFICER' && (
                  <>
                    <button
                      data-testid="qa-new-budget"
                      onClick={() => onNavigate('/budget')}
                      className={ACTION_TILE}
                    >
                      <Wallet className="w-5 h-5 text-[#8fbf4a] shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-[#ece6c4]">
                          Καταχώρηση Προϋπολογισμού
                        </p>
                        <p className="text-xs text-[#8b9479]">
                          Ορισμός ετήσιου κονδυλίου (US 1.1)
                        </p>
                      </div>
                    </button>

                    <button
                      data-testid="qa-new-contract"
                      onClick={() => onNavigate('/contracts/new')}
                      className={ACTION_TILE}
                    >
                      <PlusCircle className="w-5 h-5 text-[#c9b97a] shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-[#ece6c4]">
                          Νέα Σύμβαση Προμήθειας
                        </p>
                        <p className="text-xs text-[#8b9479]">
                          Δέσμευση κονδυλίου & παραγγελία (US 1.7)
                        </p>
                      </div>
                    </button>

                    <button
                      data-testid="qa-catalog"
                      onClick={() => onNavigate('/catalog')}
                      className={ACTION_TILE}
                    >
                      <Plane className="w-5 h-5 text-[#7f9bb0] shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-[#ece6c4]">
                          Κατάλογος Αεροσκαφών
                        </p>
                        <p className="text-xs text-[#8b9479]">
                          Προσθήκη & αναζήτηση μοντέλων (US 1.3-1.4)
                        </p>
                      </div>
                    </button>
                  </>
                )}

                {currentUser.role === 'FLEET_ENGINEER' && (
                  <>
                    <button onClick={() => onNavigate('/fleet')} className={ACTION_TILE}>
                      <PlusCircle className="w-5 h-5 text-[#c9b97a] shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-[#ece6c4]">
                          Ένταξη Αεροσκάφους στον Στόλο
                        </p>
                        <p className="text-xs text-[#8b9479]">
                          Καταχώρηση Serial Number (US 2.1)
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => onNavigate('/maintenance')}
                      className={ACTION_TILE}
                    >
                      <Wrench className="w-5 h-5 text-[#e3a72f] shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-[#ece6c4]">
                          Καταγραφή Συντήρησης & Status
                        </p>
                        <p className="text-xs text-[#8b9479]">
                          Αναφορές βλαβών & ετοιμότητα (US 2.2, 2.4)
                        </p>
                      </div>
                    </button>
                  </>
                )}

                {currentUser.role === 'SQUADRON_COMMANDER' && (
                  <>
                    <button onClick={() => onNavigate('/missions')} className={ACTION_TILE}>
                      <Navigation className="w-5 h-5 text-[#c9b97a] shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-[#ece6c4]">
                          Προγραμματισμός Αποστολής
                        </p>
                        <p className="text-xs text-[#8b9479]">
                          Δέσμευση Flight Ready μονάδων (US 3.1-3.2)
                        </p>
                      </div>
                    </button>

                    <button onClick={() => onNavigate('/missions')} className={ACTION_TILE}>
                      <Plane className="w-5 h-5 text-[#8fbf4a] shrink-0" />
                      <div>
                        <p className="font-medium text-sm text-[#ece6c4]">
                          Καταγραφή Ωρών Πτήσης
                        </p>
                        <p className="text-xs text-[#8b9479]">
                          Ενημέρωση ωρών & ελέγχου service (US 3.3)
                        </p>
                      </div>
                    </button>
                  </>
                )}
              </div>
            </Panel>
          </div>
        )}
      </main>
    </div>
  );
};