import React, { useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Shield,
  Wallet,
} from 'lucide-react';
import { createBudget } from '../api/budgetApi';
import type { ApiErrorResponse, BudgetResponse } from '../types/budget';
import type { UserRole } from '../types/dashboard';

interface CreateBudgetPageProps {
  currentUser: { username: string; role: UserRole } | null;
  onNavigate: (route: string) => void;
}

interface FormErrors {
  fiscalYear?: string;
  initialAmount?: string;
  approvalDate?: string;
  notes?: string;
}

const formatAmountForUI = (raw: string): string => {
  if (!raw) return '';
  const [intPart, decPart] = raw.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart !== undefined ? `${withDots},${decPart}` : withDots;
};

const cleanAmountInput = (typed: string): string => {
  const normalized = typed.replace(/\./g, '').replace(',', '.');
  const onlyValid = normalized.replace(/[^0-9.]/g, '');
  const parts = onlyValid.split('.');
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : onlyValid;
};

export const CreateBudgetPage: React.FC<CreateBudgetPageProps> = ({
  currentUser,
  onNavigate,
}) => {
  const currentYear = new Date().getFullYear();
  const minYear = currentYear - 5;
  const maxYear = currentYear + 5;

  const [fiscalYear, setFiscalYear] = useState<string>(String(currentYear));
  const [initialAmount, setInitialAmount] = useState<string>('');
  const [approvalDate, setApprovalDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdBudget, setCreatedBudget] = useState<BudgetResponse | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const isAuthorized = currentUser?.role === 'PROCUREMENT_OFFICER';

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('el-GR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 2,
    }).format(amount);

  const validate = (): boolean => {
    const errors: FormErrors = {};

    const parsedYear = Number(fiscalYear);
    if (!fiscalYear.trim() || !Number.isInteger(parsedYear)) {
      errors.fiscalYear = 'Εισάγετε έγκυρο ακέραιο έτος (π.χ. 2026).';
    } else if (parsedYear < minYear || parsedYear > maxYear) {
      errors.fiscalYear = 'Το οικονομικό έτος πρέπει να είναι μεταξύ ${minYear} και ${maxYear}.';
    }
	
	if (approvalDate && Number.isInteger(parsedYear)) {
	  const approvalYear = Number(approvalDate.slice(0, 4));
	  if (approvalYear > parsedYear || approvalYear < parsedYear - 1) {
		errors.approvalDate = `Η ημερομηνία έγκρισης πρέπει να είναι μεταξύ 01/01/${parsedYear - 1} και 31/12/${parsedYear}.`;
	  }
	}

    const normalizedAmountStr = initialAmount.replace(',', '.').trim();
    const parsedAmount = Number(normalizedAmountStr);
    if (!normalizedAmountStr || Number.isNaN(parsedAmount)) {
      errors.initialAmount = 'Εισάγετε έγκυρο αριθμητικό ποσό.';
    } else if (parsedAmount <= 0) {
      errors.initialAmount = 'Το ποσό προϋπολογισμού πρέπει να είναι μεγαλύτερο από 0.';
    } else if (!/^\d{1,13}(\.\d{1,2})?$/.test(normalizedAmountStr)) {
      errors.initialAmount = 'Επιτρέπονται έως 13 ακέραια ψηφία και 2 δεκαδικά.';
    }

    if (notes.trim().length > 255) {
      errors.notes = 'Οι σημειώσεις δεν μπορούν να υπερβαίνουν τους 255 χαρακτήρες.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);
    setCreatedBudget(null);

    if (!validate()) {
      return;
    }

    const normalizedAmount = Number(initialAmount.replace(',', '.').trim());

    try {
      setSubmitting(true);
      const result = await createBudget({
        fiscalYear: Number(fiscalYear),
        initialAmount: normalizedAmount,
        approvalDate: approvalDate ? approvalDate : null,
        notes: notes.trim() ? notes.trim() : null,
      });

      setCreatedBudget(result);
      setInitialAmount('');
      setApprovalDate('');
      setNotes('');
      setFieldErrors({});
    } catch (err) {
      if (axios.isAxiosError<ApiErrorResponse>(err)) {
        const status = err.response?.status;
        const data = err.response?.data;

        if (status === 401) {
          setServerError('Η συνεδρία δεν είναι αυθεντικοποιημένη. Συνδεθείτε ξανά.');
        } else if (status === 403) {
          setServerError(
            'Δεν έχετε δικαίωμα καταχώρησης προϋπολογισμού (απαιτείται ρόλος Αξιωματικού Προμηθειών).'
          );
        } else if (data?.details && Object.keys(data.details).length > 0) {
          setFieldErrors((prev) => ({ ...prev, ...data.details }));
          setServerError(data.message || 'Αποτυχία ελέγχου εγκυρότητας.');
        } else if (data?.message) {
          setServerError(data.message);
        } else {
          setServerError('Αδυναμία επικοινωνίας με τον διακομιστή.');
        }
      } else {
        setServerError('Προέκυψε απρόσμενο σφάλμα κατά την υποβολή.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#0a0d09] text-[#d9d6c0]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(125,143,63,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(125,143,63,0.045) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    >
      <header className="border-b border-[#2b3324] bg-[#0d110a]/95">
        <div className="h-1 w-full bg-[repeating-linear-gradient(135deg,#7d8f3f_0,#7d8f3f_10px,#0d110a_10px,#0d110a_20px)]" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#1a2013] border border-[#7d8f3f]">
              <Shield className="w-5 h-5 text-[#a6b85c]" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-wide uppercase text-[#ece6c4]">
                Διαχείριση Προϋπολογισμού
              </h1>
              <p className="text-xs text-[#8b9479]">US-AP-01 • Καταχώρηση Ετήσιου Κονδυλίου</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2 px-3 py-2 border border-[#2b3324] bg-[#141a0f] hover:border-[#7d8f3f] text-sm text-[#ece6c4] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Επιστροφή
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!isAuthorized ? (
          <div className="p-6 border border-[#d9482b]/70 border-l-4 border-l-[#d9482b] bg-[#2a100c] text-[#f08a73] flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Μη εξουσιοδοτημένη πρόσβαση</p>
              <p className="text-xs mt-1">
                Μόνο ο Αξιωματικός Προμηθειών μπορεί να καταχωρήσει νέο προϋπολογισμό.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative border border-[#2b3324] bg-[#11150e] p-6 sm:p-8">
            <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
            <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />

            <div className="flex items-center gap-3 pb-4 mb-6 border-b border-[#2b3324]">
              <Wallet className="w-6 h-6 text-[#8fbf4a]" />
              <div>
                <h2 className="text-xl font-bold text-[#ece6c4]">
                  Καταχώρηση Νέου Προϋπολογισμού
                </h2>
                <p className="text-xs text-[#8b9479]">
                  Ορισμός εγκεκριμένου ετήσιου κονδυλίου προμηθειών (με αυτόματη καταγραφή στο audit log)
                </p>
              </div>
            </div>

            {serverError && (
              <div
                role="alert"
                data-testid="budget-error-banner"
                className="mb-6 p-4 border border-[#d9482b]/70 border-l-4 border-l-[#d9482b] bg-[#2a100c] text-[#f08a73] text-sm flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {createdBudget && (
              <div
                role="status"
                data-testid="budget-success-banner"
                className="mb-6 p-4 border border-[#7d8f3f] border-l-4 border-l-[#8fbf4a] bg-[#16200f] text-[#d9e8b8] text-sm flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-[#8fbf4a] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Ο προϋπολογισμός για το έτος {createdBudget.fiscalYear} καταχωρήθηκε επιτυχώς.
                  </p>
                  <p className="text-xs text-[#a6b85c] mt-1 font-mono">
                    ID #{createdBudget.id} • Ποσό: {formatCurrency(createdBudget.initialAmount)}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="fiscalYear"
                    className="block text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                  >
                    Οικονομικό Έτος *
                  </label>
                  <input
                    id="fiscalYear"
                    name="fiscalYear"
                    type="number"
                    min={minYear}
                    max={maxYear}
                    step={1}
                    value={fiscalYear}
                    onChange={(e) => setFiscalYear(e.target.value)}
                    data-testid="fiscal-year-input"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                    placeholder="π.χ. 2026"
                  />
                  {fieldErrors.fiscalYear && (
                    <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.fiscalYear}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="initialAmount"
                    className="block text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                  >
                    Εγκεκριμένο Ποσό (€) *
                  </label>
                  <input
                    id="initialAmount"
                    name="initialAmount"
                    type="text"
					inputMode="decimal"
                    value={formatAmountForUI(initialAmount)}
                    onChange={(e) => setInitialAmount(cleanAmountInput(e.target.value))}
                    data-testid="initial-amount-input"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                    placeholder="π.χ. 250.000.000,00"
                  />
                  {fieldErrors.initialAmount && (
                    <p className="mt-1.5 text-xs text-[#f08a73]">
                      {fieldErrors.initialAmount}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="approvalDate"
                  className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Ημερομηνία Έγκρισης (Προαιρετικό)
                </label>
                <input
                  id="approvalDate"
                  name="approvalDate"
                  type="date"
                  value={approvalDate}
                  onChange={(e) => setApprovalDate(e.target.value)}
                  data-testid="approval-date-input"
                  className="w-full sm:w-1/2 px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                />
                {fieldErrors.approvalDate && (
                  <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.approvalDate}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="notes"
                  className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Αιτιολογία / Σημειώσεις Audit Log (Προαιρετικό)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  maxLength={255}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  data-testid="notes-input"
                  className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] text-sm focus:outline-none focus:border-[#a6b85c]"
                  placeholder="π.χ. Ετήσιος αμυντικός προϋπολογισμός προμηθειών Π.Α."
                />
                <div className="flex justify-between mt-1">
                  {fieldErrors.notes ? (
                    <p className="text-xs text-[#f08a73]">{fieldErrors.notes}</p>
                  ) : (
                    <span />
                  )}
                  <span className="text-xs text-[#8b9479] font-mono">
                    {notes.length}/255
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#2b3324] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="px-4 py-2.5 border border-[#2b3324] bg-[#141a0f] hover:border-[#7d8f3f] text-sm text-[#d9d6c0] transition-colors"
                >
                  Ακύρωση
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="submit-budget-btn"
                  className="px-6 py-2.5 bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 text-[#0a0d09] font-bold text-sm tracking-wide transition-colors"
                >
                  {submitting ? 'Αποθήκευση...' : 'Καταχώρηση Προϋπολογισμού'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};