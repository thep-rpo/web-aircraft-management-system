import React, { useEffect, useMemo, useState } from 'react';
import {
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
        className: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    case 'CONTRACT_RESERVED':
      return {
        label: 'Δέσμευση Σύμβασης',
        className: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    case 'CONTRACT_RELEASED':
      return {
        label: 'Αποδέσμευση Ποσού',
        className: 'bg-slate-100 text-slate-700 border-slate-300',
      };
    case 'CONTRACT_SETTLED':
      return {
        label: 'Εκκαθάριση / Πληρωμή',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    default:
      return {
        label: actionType,
        className: 'bg-gray-100 text-gray-700 border-gray-200',
      };
  }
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 p-6 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Απαιτείται Σύνδεση</h2>
          <p className="text-sm text-slate-600">
            Παρακαλώ συνδεθείτε με λογαριασμό Αξιωματικού Προμηθειών ή Διαχειριστή Συστήματος.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Σύνδεση
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              Αρχική
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl border border-red-200 p-6 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Μη Εξουσιοδοτημένη Πρόσβαση</h2>
          <p className="text-sm text-slate-600">
            Ο ρόλος <strong>{currentUser.role}</strong> δεν έχει δικαίωμα προβολής του
            προϋπολογισμού.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-800 rounded-lg hover:bg-slate-900"
          >
            Επιστροφή στην Αρχική
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition mb-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Επιστροφή στην Αρχική
            </button>
            <h1 className="text-2xl font-bold text-slate-900">
              Οικονομική Επισκόπηση Προϋπολογισμού
            </h1>
            <p className="text-sm text-slate-500">
              Παρακολούθηση διαθέσιμων κονδυλίων, δεσμεύσεων συμβάσεων και ιστορικού κινήσεων.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {budgets.length > 0 && (
              <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 shadow-sm">
                <Calendar className="w-4 h-4 text-slate-500" />
                <label
                  htmlFor="fiscal-year-select"
                  className="text-sm font-medium text-slate-600"
                >
                  Έτος:
                </label>
                <select
                  id="fiscal-year-select"
                  value={selectedYear ?? ''}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="text-sm font-semibold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
                >
                  {budgets.map((b) => (
                    <option key={b.id} value={b.fiscalYear}>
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
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Ανανέωση
            </button>

            {currentUser.role === 'PROCUREMENT_OFFICER' && (
              <button
                type="button"
                onClick={() => onNavigate('/budget')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Νέος Προϋπολογισμός
              </button>
            )}
          </div>
        </div>

        {/* Μήνυμα Σφάλματος */}
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Κατάσταση φόρτωσης */}
        {loading ? (
          <div className="flex items-center justify-center min-h-[300px]">
            <div className="flex items-center gap-3 text-slate-600">
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Φόρτωση προϋπολογισμού...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Κατάσταση χωρίς καταχωρημένο κονδύλι */}
            {!error && !activeBudget && (
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-5 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-amber-900">
                    Δεν υπάρχει καταχωρημένος προϋπολογισμός
                  </h2>
                  <p className="text-sm text-amber-800 mt-1">
                    Δεν έχει οριστεί ακόμα ετήσιο κονδύλι προμηθειών. Τα τρέχοντα υπόλοιπα
                    εμφανίζονται ως <strong>0,00 €</strong>.
                  </p>
                </div>
              </div>
            )}

            {/* 3 Κάρτες Οικονομικής Επισκόπησης */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Κάρτα 1: Αρχικός Προϋπολογισμός */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">
                    Αρχικός Προϋπολογισμός {activeBudget ? `(${activeBudget.fiscalYear})` : ''}
                  </span>
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>
                <p
                  data-testid="initial-amount"
                  className="text-2xl font-bold text-slate-900 mt-4"
                >
                  {formatCurrency(activeBudget?.initialAmount ?? 0)}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  {activeBudget?.approvalDate
                    ? `Ημ/νία έγκρισης: ${new Date(activeBudget.approvalDate).toLocaleDateString('el-GR')}`
                    : 'Εγκεκριμένο ετήσιο κονδύλι προμηθειών'}
                </p>
              </div>

              {/* Κάρτα 2: Δεσμευμένο / Δαπανηθέν Ποσό */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">
                    Δεσμευμένο / Δαπανηθέν Ποσό
                  </span>
                  <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
                    <Lock className="w-5 h-5" />
                  </div>
                </div>
                <p
                  data-testid="reserved-amount"
                  className="text-2xl font-bold text-slate-900 mt-4"
                >
                  {formatCurrency(activeBudget?.reservedAmount ?? 0)}
                </p>
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Απορρόφηση κονδυλίου</span>
                    <span>{utilizationPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div
                      className="bg-amber-500 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${utilizationPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Κάρτα 3: Διαθέσιμο Υπόλοιπο */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Διαθέσιμο Υπόλοιπο</span>
                  <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>
                <p
                  data-testid="available-balance"
                  className="text-2xl font-bold text-emerald-700 mt-4"
                >
                  {formatCurrency(activeBudget?.availableBalance ?? 0)}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Διαθέσιμο προς δέσμευση για νέες συμβάσεις
                </p>
              </div>
            </div>

            {/* Πίνακας Ιστορικού / Audit Log */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-slate-600" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Ιστορικό Κινήσεων Προϋπολογισμού (Audit Log)
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  {activeBudget?.logs.length ?? 0} εγγραφές
                </span>
              </div>

              {!activeBudget || activeBudget.logs.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Δεν υπάρχουν καταγεγραμμένες κινήσεις για το επιλεγμένο οικονομικό έτος.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-slate-600 font-medium">
                      <tr>
                        <th className="px-6 py-3 text-left">Ημερομηνία & Ώρα</th>
                        <th className="px-6 py-3 text-left">Ενέργεια</th>
                        <th className="px-6 py-3 text-right">Μεταβολή Ποσού</th>
                        <th className="px-6 py-3 text-right">Προηγούμενο Υπόλοιπο</th>
                        <th className="px-6 py-3 text-right">Νέο Υπόλοιπο</th>
                        <th className="px-6 py-3 text-left">Σημειώσεις / Αναφορά</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {activeBudget.logs.map((log) => {
                        const badge = getActionBadge(log.actionType);
                        const isPositive = log.amountDelta >= 0;
                        return (
                          <tr key={log.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                              {formatDateTime(log.createdAt)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td
                              className={`px-6 py-4 whitespace-nowrap text-right font-semibold ${
                                isPositive ? 'text-emerald-600' : 'text-amber-700'
                              }`}
                            >
                              {isPositive ? '+' : ''}
                              {formatCurrency(log.amountDelta)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-slate-500">
                              {formatCurrency(log.oldAmount)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-slate-900">
                              {formatCurrency(log.newAmount)}
                            </td>
                            <td className="px-6 py-4 text-slate-600 max-w-xs truncate">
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
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default BudgetOverviewPage;