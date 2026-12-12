import React, { useEffect, useMemo, useState } from 'react';
import {
  Shield,
  Wallet,
  Lock,
  CheckCircle2,
  History,
  AlertCircle,
  Calendar,
  RefreshCw,
  ArrowLeft,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { budgetApi } from '../api/budgetApi';
import type { BudgetActionType, BudgetOverviewResponse } from '../types/budget';

interface CurrentUser {
  username: string;
  role: string;
}

interface BudgetOverviewPageProps {
  onNavigate: (nextRoute: string) => void;
  currentUser: CurrentUser | null;
}

const ALLOWED_ROLES = ['PROCUREMENT_OFFICER', 'SYSTEM_ADMIN'];

const ROLE_LABELS: Record<string, string> = {
  PROCUREMENT_OFFICER: 'Αξιωματικός Προμηθειών',
  FLEET_ENGINEER: 'Μηχανικός Στόλου',
  SQUADRON_COMMANDER: 'Διοικητής Μοίρας',
  SYSTEM_ADMIN: 'Administrator Συστήματος',
};

const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('el-GR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value ?? 0);

const formatDateTime = (isoString?: string | null): string => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('el-GR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

const getActionBadge = (actionType: BudgetActionType) => {
  switch (actionType) {
    case 'BUDGET_CREATED':
      return {
        label: 'Καταχώρηση Προϋπολογισμού',
        className: 'bg-[#1a242b] text-[#7f9bb0] border-[#364b59]',
      };
    case 'CONTRACT_RESERVED':
      return {
        label: 'Δέσμευση Σύμβασης',
        className: 'bg-[#2a2108] text-[#f0cf82] border-[#6b5318]',
      };
    case 'CONTRACT_RELEASED':
      return {
        label: 'Αποδέσμευση Ποσού',
        className: 'bg-[#1a1e16] text-[#b9b69c] border-[#3a4232]',
      };
    case 'CONTRACT_SETTLED':
      return {
        label: 'Εκκαθάριση / Πληρωμή',
        className: 'bg-[#1a2013] text-[#8fbf4a] border-[#4a5530]',
      };
    default:
      return {
        label: actionType,
        className: 'bg-[#1a1e16] text-[#b9b69c] border-[#3a4232]',
      };
  }
};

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

const GRID_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(rgba(125,143,63,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(125,143,63,0.045) 1px, transparent 1px)',
  backgroundSize: '40px 40px',
};

export const BudgetOverviewPage: React.FC<BudgetOverviewPageProps> = ({
  onNavigate,
  currentUser,
}) => {
  const [budgets, setBudgets] = useState<BudgetOverviewResponse[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isAuthorized = Boolean(currentUser && ALLOWED_ROLES.includes(currentUser.role));

  const loadBudgets = async () => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await budgetApi.getAllBudgets();
      setBudgets(data);
      if (data.length > 0) {
        setSelectedYear((prev) =>
          prev && data.some((b) => b.fiscalYear === prev) ? prev : data[0].fiscalYear
        );
      } else {
        setSelectedYear(null);
      }
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setError('Δεν έχετε δικαίωμα προβολής του προϋπολογισμού.');
      } else {
        setError(
          err?.response?.data?.message ||
            'Αδυναμία φόρτωσης στοιχείων προϋπολογισμού. Ελέγξτε ότι τρέχει το Backend.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBudgets();
  }, [isAuthorized]);

  const activeBudget = useMemo(
    () => budgets.find((b) => b.fiscalYear === selectedYear) ?? null,
    [budgets, selectedYear]
  );

  const utilizationPercent = useMemo(() => {
    if (!activeBudget || activeBudget.initialAmount <= 0) return 0;
    return Math.min(
      100,
      Math.round((activeBudget.reservedAmount / activeBudget.initialAmount) * 100)
    );
  }, [activeBudget]);

  if (!currentUser) {
    return (
      <div
        className="min-h-screen bg-[#0a0d09] text-[#d9d6c0] [color-scheme:dark] flex items-center justify-center p-4"
        style={GRID_BG_STYLE}
      >
        <Panel className="max-w-md w-full p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-[#2a2108] border border-[#e3a72f] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6 text-[#e3a72f]" />
          </div>
          <h2 className="text-lg font-bold text-[#ece6c4] uppercase tracking-wide">
            Απαιτείται Σύνδεση
          </h2>
          <p className="text-sm text-[#8b9479]">
            Παρακαλώ συνδεθείτε με λογαριασμό Αξιωματικού Προμηθειών ή Διαχειριστή Συστήματος.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="px-4 py-2 text-sm font-bold text-[#0a0d09] bg-[#7d8f3f] hover:bg-[#93a64a] transition-colors"
            >
              Σύνδεση
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 text-sm font-medium text-[#d9d6c0] border border-[#2b3324] bg-[#141a0f] hover:border-[#7d8f3f] transition-colors"
            >
              Αρχική
            </button>
          </div>
        </Panel>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div
        className="min-h-screen bg-[#0a0d09] text-[#d9d6c0] [color-scheme:dark] flex items-center justify-center p-4"
        style={GRID_BG_STYLE}
      >
        <Panel className="max-w-md w-full p-8 text-center space-y-4 border-[#d9482b]/60">
          <div className="w-12 h-12 bg-[#3a1510] border border-[#d9482b] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6 text-[#f08a73]" />
          </div>
          <h2 className="text-lg font-bold text-[#ece6c4] uppercase tracking-wide">
            Μη Εξουσιοδοτημένη Πρόσβαση
          </h2>
          <p className="text-sm text-[#8b9479]">
            Ο ρόλος <strong className="text-[#c9b97a] font-mono">{currentUser.role}</strong> δεν
            έχει δικαίωμα προβολής του προϋπολογισμού.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-4 py-2 text-sm font-bold text-[#0a0d09] bg-[#7d8f3f] hover:bg-[#93a64a] transition-colors"
          >
            Επιστροφή στην Αρχική
          </button>
        </Panel>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#0a0d09] text-[#d9d6c0] [color-scheme:dark]"
      style={GRID_BG_STYLE}
    >
      {/* Top Bar (ίδιο στυλ με HomePage) */}
      <header className="sticky top-0 z-10 border-b border-[#2b3324] bg-[#0d110a]/95 backdrop-blur">
        <div className="h-1 w-full bg-[repeating-linear-gradient(135deg,#7d8f3f_0,#7d8f3f_10px,#0d110a_10px,#0d110a_20px)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-4">
          <div
            className="flex items-center gap-3 cursor-pointer shrink-0"
            onClick={() => onNavigate('/')}
          >
            <div className="p-2 bg-[#1a2013] border border-[#7d8f3f] shrink-0">
              <Shield className="w-5 h-5 text-[#a6b85c]" />
            </div>
            <div>
              <span className="block font-bold text-sm lg:text-base tracking-wide uppercase text-[#ece6c4] whitespace-nowrap leading-tight">
                HAF Fleet & Procurement
              </span>
              <span className="hidden xl:block text-[11px] text-[#8b9479] whitespace-nowrap leading-tight mt-0.5">
                Οικονομική Διεύθυνση & Προϋπολογισμός
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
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
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#2b3324] bg-[#141a0f] hover:border-[#7d8f3f] text-xs lg:text-sm text-[#d9d6c0] hover:text-[#ece6c4] whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0 text-[#a6b85c]" />
              Επιστροφή στην Αρχική
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Page Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#2b3324] pb-5">
          <div className="border-l-4 border-[#a6b85c] pl-4 space-y-1">
            <h1 className="text-2xl font-bold text-[#ece6c4] tracking-tight">
              Οικονομική Επισκόπηση Προϋπολογισμού
            </h1>
            <p className="text-sm text-[#8b9479]">
              Παρακολούθηση διαθέσιμων κονδυλίων, δεσμεύσεων συμβάσεων και ιστορικού κινήσεων.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {budgets.length > 0 && (
              <div className="flex items-center gap-2 bg-[#11150e] border border-[#2b3324] px-3 py-2">
                <Calendar className="w-4 h-4 text-[#a6b85c]" />
                <label
                  htmlFor="fiscal-year-select"
                  className="text-xs uppercase tracking-wider font-medium text-[#8b9479]"
                >
                  Έτος:
                </label>
                <select
                  id="fiscal-year-select"
                  value={selectedYear ?? ''}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="text-sm font-bold font-mono text-[#ece6c4] bg-[#11150e] focus:outline-none cursor-pointer"
                >
                  {budgets.map((b) => (
                    <option key={b.id} value={b.fiscalYear} className="bg-[#11150e] text-[#ece6c4]">
                      {b.fiscalYear}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={loadBudgets}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#d9d6c0] bg-[#141a0f] border border-[#2b3324] hover:border-[#7d8f3f] hover:text-[#ece6c4] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 text-[#a6b85c] ${loading ? 'animate-spin' : ''}`} />
              Ανανέωση
            </button>

            {currentUser.role === 'PROCUREMENT_OFFICER' && (
              <button
                type="button"
                onClick={() => onNavigate('/budget')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-[#0a0d09] bg-[#7d8f3f] hover:bg-[#93a64a] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Νέος Προϋπολογισμός
              </button>
            )}
          </div>
        </div>

        {/* Μήνυμα Σφάλματος */}
        {error && (
          <div className="flex items-center gap-3 p-4 border border-[#d9482b]/70 border-l-4 border-l-[#d9482b] bg-[#3a1510]/60 text-[#f08a73]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Κατάσταση φόρτωσης */}
        {loading ? (
          <div className="flex items-center justify-center min-h-[300px]">
            <div className="flex items-center gap-3 text-[#8b9479] font-mono">
              <RefreshCw className="w-5 h-5 animate-spin text-[#a6b85c]" />
              <span>Φόρτωση προϋπολογισμού...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Κατάσταση χωρίς καταχωρημένο κονδύλι */}
            {!error && !activeBudget && (
              <div className="border border-[#e3a72f]/60 border-l-4 border-l-[#e3a72f] bg-[#2a2108]/70 p-5 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#e3a72f] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#f0cf82]">
                    Δεν υπάρχει καταχωρημένος προϋπολογισμός
                  </h2>
                  <p className="text-sm text-[#d9d6c0]/85 mt-1">
                    Δεν έχει οριστεί ακόμα ετήσιο κονδύλι προμηθειών. Τα τρέχοντα υπόλοιπα
                    εμφανίζονται ως <strong className="font-mono text-[#ece6c4]">0,00 €</strong>.
                  </p>
                </div>
              </div>
            )}

            {/* 3 Κάρτες Οικονομικής Επισκόπησης */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Κάρτα 1: Αρχικός Προϋπολογισμός */}
              <Panel className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#8b9479]">
                    Αρχικός Προϋπολογισμός {activeBudget ? `(${activeBudget.fiscalYear})` : ''}
                  </span>
                  <div className="p-2 bg-[#1a242b] border border-[#364b59] text-[#7f9bb0]">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>
                <p
                  data-testid="initial-amount"
                  className="text-2xl font-bold text-[#ece6c4] font-mono mt-4"
                >
                  {formatCurrency(activeBudget?.initialAmount ?? 0)}
                </p>
                <p className="text-xs text-[#8b9479] mt-2">
                  {activeBudget?.approvalDate
                    ? `Ημ/νία έγκρισης: ${new Date(activeBudget.approvalDate).toLocaleDateString('el-GR')}`
                    : 'Εγκεκριμένο ετήσιο κονδύλι προμηθειών'}
                </p>
              </Panel>

              {/* Κάρτα 2: Δεσμευμένο / Δαπανηθέν Ποσό */}
              <Panel className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#8b9479]">
                    Δεσμευμένο / Δαπανηθέν Ποσό
                  </span>
                  <div className="p-2 bg-[#2a2108] border border-[#6b5318] text-[#e3a72f]">
                    <Lock className="w-5 h-5" />
                  </div>
                </div>
                <p
                  data-testid="reserved-amount"
                  className="text-2xl font-bold text-[#c9b97a] font-mono mt-4"
                >
                  {formatCurrency(activeBudget?.reservedAmount ?? 0)}
                </p>
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-[#8b9479] mb-1">
                    <span>Απορρόφηση κονδυλίου</span>
                    <span className="font-mono text-[#ece6c4]">{utilizationPercent}%</span>
                  </div>
                  <div className="relative w-full bg-[#0a0d09] border border-[#2b3324] h-2.5 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        utilizationPercent > 90
                          ? 'bg-[#d9482b]'
                          : utilizationPercent > 70
                          ? 'bg-[#e3a72f]'
                          : 'bg-[#7d8f3f]'
                      }`}
                      style={{ width: `${utilizationPercent}%` }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(90deg, transparent 0, transparent calc(10% - 1px), #0a0d09 calc(10% - 1px), #0a0d09 10%)',
                      }}
                    />
                  </div>
                </div>
              </Panel>

              {/* Κάρτα 3: Διαθέσιμο Υπόλοιπο */}
              <Panel className="p-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#8b9479]">Διαθέσιμο Υπόλοιπο</span>
                  <div className="p-2 bg-[#1a2013] border border-[#4a5530] text-[#8fbf4a]">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>
                <p
                  data-testid="available-balance"
                  className="text-2xl font-bold text-[#8fbf4a] font-mono mt-4"
                >
                  {formatCurrency(activeBudget?.availableBalance ?? 0)}
                </p>
                <p className="text-xs text-[#8b9479] mt-2">
                  Διαθέσιμο προς δέσμευση για νέες συμβάσεις
                </p>
              </Panel>
            </div>

            {/* Πίνακας Ιστορικού / Audit Log */}
            <Panel className="overflow-hidden">
              <div className="px-6 py-4 border-b border-[#2b3324] bg-[#0d110a] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <History className="w-5 h-5 text-[#a6b85c]" />
                  <h2 className="text-base font-semibold text-[#ece6c4]">
                    Ιστορικό Κινήσεων Προϋπολογισμού (Audit Log)
                  </h2>
                </div>
                <span className="text-xs font-mono text-[#c9b97a] bg-[#1a2013] border border-[#4a5530] px-2.5 py-1">
                  {activeBudget?.logs.length ?? 0} εγγραφές
                </span>
              </div>

              {!activeBudget || activeBudget.logs.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#8b9479]">
                  Δεν υπάρχουν καταγεγραμμένες κινήσεις για το επιλεγμένο οικονομικό έτος.
                </div>
              ) : (
                <div className="w-full overflow-x-auto [color-scheme:dark]">
                  <table className="w-full divide-y divide-[#2b3324] text-sm">
                    <thead className="bg-[#0c0f09] text-[#8b9479] text-xs uppercase tracking-wider font-medium">
                      <tr>
                        <th className="px-4 py-3.5 text-left whitespace-nowrap">Ημερομηνία & Ώρα</th>
                        <th className="px-4 py-3.5 text-left whitespace-nowrap">Ενέργεια</th>
                        <th className="px-4 py-3.5 text-right whitespace-nowrap">Μεταβολή Ποσού</th>
                        <th className="px-4 py-3.5 text-right whitespace-nowrap">Προηγούμενο Υπόλοιπο</th>
                        <th className="px-4 py-3.5 text-right whitespace-nowrap">Νέο Υπόλοιπο</th>
                        <th className="px-4 py-3.5 text-left">Σημειώσεις / Αναφορά</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2b3324] bg-[#11150e]">
                      {activeBudget.logs.map((log) => {
                        const badge = getActionBadge(log.actionType);
                        const isPositive = log.amountDelta >= 0;
                        return (
                          <tr key={log.id} className="hover:bg-[#1a2013]/70 transition-colors">
                            <td className="px-4 py-4 whitespace-nowrap text-[#b9b69c] font-mono text-xs">
                              {formatDateTime(log.createdAt)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium border ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td
                              className={`px-4 py-4 whitespace-nowrap text-right font-semibold font-mono ${
                                isPositive ? 'text-[#8fbf4a]' : 'text-[#e3a72f]'
                              }`}
                            >
                              {isPositive ? '+' : ''}
                              {formatCurrency(log.amountDelta)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-right text-[#8b9479] font-mono">
                              {formatCurrency(log.oldAmount)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-right font-semibold text-[#ece6c4] font-mono">
                              {formatCurrency(log.newAmount)}
                            </td>
                            <td className="px-4 py-4 text-[#d9d6c0] break-words">
                              {log.notes ||
                                (log.referenceId ? `Αναφορά #${log.referenceId}` : '—')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </>
        )}
      </main>
    </div>
  );
};

export default BudgetOverviewPage;