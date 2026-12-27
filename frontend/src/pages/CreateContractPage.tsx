import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Calendar,
  CheckCircle2,
  FileSignature,
  FileText,
  Loader2,
  Plane,
  Save,
  Send,
  Shield,
} from 'lucide-react';
import { fetchAircraftModels } from '../api/aircraftModelsApi';
import { budgetApi } from '../api/budgetApi';
import { contractApi } from '../api/contractApi';
import type { AircraftModel } from '../types/aircraftModel';
import type { ApiErrorResponse, BudgetOverviewResponse } from '../types/budget';
import { CONTRACT_STATUS_LABELS, type ContractResponse } from '../types/contract';
import type { UserRole } from '../types/dashboard';

interface CreateContractPageProps {
  currentUser: { username: string; role: UserRole } | null;
  onNavigate: (route: string) => void;
}

interface FormErrors {
  modelId?: string;
  quantity?: string;
  deliveryDeadline?: string;
  notes?: string;
}

const MAX_QUANTITY = 500;

// Local YYYY-MM-DD (toISOString would shift the day because of the UTC offset)
const toLocalIsoDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getTomorrow = (): string => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toLocalIsoDate(date);
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('el-GR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(amount);

export const CreateContractPage: React.FC<CreateContractPageProps> = ({
  currentUser,
  onNavigate,
}) => {
  // Computed once on mount so they stay stable across re-renders
  const [currentYear] = useState<number>(() => new Date().getFullYear());
  const [minDeadline] = useState<string>(getTomorrow);

  const [models, setModels] = useState<AircraftModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState<boolean>(true);
  const [modelsError, setModelsError] = useState<string | null>(null);

  const [budget, setBudget] = useState<BudgetOverviewResponse | null>(null);
  const [budgetLoading, setBudgetLoading] = useState<boolean>(true);

  const [modelId, setModelId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [deliveryDeadline, setDeliveryDeadline] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdContract, setCreatedContract] = useState<ContractResponse | null>(null);
  const [submitting, setSubmitting] = useState<'draft' | 'final' | null>(null);

  const isAuthorized = currentUser?.role === 'PROCUREMENT_OFFICER';

  // budgetLoading starts as true; later refreshes update the numbers in place
  const loadBudget = useCallback(async () => {
    try {
      setBudget(await budgetApi.getBudgetByFiscalYear(currentYear));
    } catch {
      // 404 = δεν έχει καταχωρηθεί προϋπολογισμός για το τρέχον έτος
      setBudget(null);
    } finally {
      setBudgetLoading(false);
    }
  }, [currentYear]);

  useEffect(() => {
    if (!isAuthorized) return;

    let cancelled = false;
    (async () => {
      try {
        const data = await fetchAircraftModels({ activeOnly: true });
        if (!cancelled) setModels(data);
      } catch {
        if (!cancelled) setModelsError('Αδυναμία φόρτωσης του καταλόγου μοντέλων αεροσκαφών.');
      } finally {
        if (!cancelled) setModelsLoading(false);
      }
    })();
    loadBudget();

    return () => {
      cancelled = true;
    };
  }, [isAuthorized, loadBudget]);

  const selectedModel = useMemo(
    () => models.find((m) => String(m.id) === modelId) ?? null,
    [models, modelId]
  );

  const parsedQuantity = Number(quantity);
  const quantityIsValid =
    Number.isInteger(parsedQuantity) && parsedQuantity >= 1 && parsedQuantity <= MAX_QUANTITY;

  const totalCost =
    selectedModel && quantityIsValid
      ? Math.round(selectedModel.unitCost * parsedQuantity * 100) / 100
      : null;

  const availableBalance = budget?.availableBalance ?? null;
  const remainingAfter =
    totalCost !== null && availableBalance !== null ? availableBalance - totalCost : null;
  const exceedsBudget = remainingAfter !== null && remainingAfter < 0;

  const validate = (isDraft: boolean): boolean => {
    const errors: FormErrors = {};

    if (!modelId) {
      errors.modelId = 'Επιλέξτε μοντέλο αεροσκάφους.';
    }

    if (!quantity.trim() || !Number.isInteger(parsedQuantity)) {
      errors.quantity = 'Εισάγετε έγκυρη ακέραια ποσότητα.';
    } else if (parsedQuantity < 1 || parsedQuantity > MAX_QUANTITY) {
      errors.quantity = `Η ποσότητα πρέπει να είναι μεταξύ 1 και ${MAX_QUANTITY}.`;
    }

    if (!deliveryDeadline) {
      errors.deliveryDeadline = 'Η προθεσμία παράδοσης είναι υποχρεωτική.';
    } else if (deliveryDeadline < minDeadline) {
      errors.deliveryDeadline = 'Η προθεσμία παράδοσης πρέπει να είναι μελλοντική ημερομηνία.';
    }

    if (notes.trim().length > 255) {
      errors.notes = 'Οι σημειώσεις δεν μπορούν να υπερβαίνουν τους 255 χαρακτήρες.';
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return false;
    }

    // Η οριστική υποβολή δεσμεύει κονδύλι: έλεγχος πριν σταλεί στον server (ο server ελέγχει ξανά)
    if (!isDraft && !budget) {
      setServerError(
        `Δεν υπάρχει καταχωρημένος προϋπολογισμός για το ${currentYear}. Μπορείτε να αποθηκεύσετε τη σύμβαση ως προσχέδιο.`
      );
      return false;
    }
    if (!isDraft && exceedsBudget) {
      setServerError(
        'Το συνολικό κόστος υπερβαίνει το διαθέσιμο υπόλοιπο. Μειώστε την ποσότητα ή αποθηκεύστε ως προσχέδιο.'
      );
      return false;
    }

    return true;
  };

  const submit = async (isDraft: boolean) => {
    setServerError(null);
    setCreatedContract(null);

    if (!validate(isDraft)) {
      return;
    }

    try {
      setSubmitting(isDraft ? 'draft' : 'final');
      const result = await contractApi.createContract({
        modelId: Number(modelId),
        quantity: parsedQuantity,
        deliveryDeadline,
        draft: isDraft,
        notes: notes.trim() ? notes.trim() : null,
      });

      setCreatedContract(result);
      setModelId('');
      setQuantity('1');
      setDeliveryDeadline('');
      setNotes('');
      setFieldErrors({});

      if (!isDraft) {
        loadBudget();
      }
    } catch (err) {
      if (axios.isAxiosError<ApiErrorResponse>(err)) {
        const status = err.response?.status;
        const data = err.response?.data;

        if (status === 401) {
          setServerError('Η συνεδρία δεν είναι αυθεντικοποιημένη. Συνδεθείτε ξανά.');
        } else if (status === 403) {
          setServerError(
            'Δεν έχετε δικαίωμα καταχώρησης σύμβασης (απαιτείται ρόλος Αξιωματικού Προμηθειών).'
          );
        } else if (data?.details && Object.keys(data.details).length > 0) {
          setFieldErrors((prev) => ({ ...prev, ...data.details }));
          setServerError('Ελέγξτε τα πεδία της φόρμας.');
        } else if (data?.message) {
          setServerError(data.message);
          if (data.errorCode === 'INSUFFICIENT_BUDGET') {
            loadBudget();
          }
        } else {
          setServerError('Αδυναμία επικοινωνίας με τον διακομιστή.');
        }
      } else {
        setServerError('Προέκυψε απρόσμενο σφάλμα κατά την υποβολή.');
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit(false);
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#1a2013] border border-[#7d8f3f]">
              <Shield className="w-5 h-5 text-[#a6b85c]" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-wide uppercase text-[#ece6c4]">
                Συμβάσεις Προμηθειών
              </h1>
              <p className="text-xs text-[#8b9479]">US-AP-03 • Καταχώρηση Νέας Σύμβασης</p>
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

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!isAuthorized ? (
          <div className="p-6 border border-[#d9482b]/70 border-l-4 border-l-[#d9482b] bg-[#2a100c] text-[#f08a73] flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Μη εξουσιοδοτημένη πρόσβαση</p>
              <p className="text-xs mt-1">
                Μόνο ο Αξιωματικός Προμηθειών μπορεί να καταχωρήσει νέα σύμβαση.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Φόρμα */}
            <div className="lg:col-span-2 relative border border-[#2b3324] bg-[#11150e] p-6 sm:p-8">
              <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
              <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />

              <div className="flex items-center gap-3 pb-4 mb-6 border-b border-[#2b3324]">
                <FileSignature className="w-6 h-6 text-[#c9b97a]" />
                <div>
                  <h2 className="text-xl font-bold text-[#ece6c4]">Νέα Σύμβαση Προμήθειας</h2>
                  <p className="text-xs text-[#8b9479]">
                    Επιλογή μοντέλου, ποσότητας και χρονοδιαγράμματος παράδοσης
                  </p>
                </div>
              </div>

              {serverError && (
                <div
                  role="alert"
                  data-testid="contract-error-banner"
                  className="mb-6 p-4 border border-[#d9482b]/70 border-l-4 border-l-[#d9482b] bg-[#2a100c] text-[#f08a73] text-sm flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{serverError}</span>
                </div>
              )}

              {createdContract && (
                <div
                  role="status"
                  data-testid="contract-success-banner"
                  className="mb-6 p-4 border border-[#7d8f3f] border-l-4 border-l-[#8fbf4a] bg-[#16200f] text-[#d9e8b8] text-sm flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#8fbf4a] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      {createdContract.status === 'DRAFT'
                        ? `Η σύμβαση ${createdContract.contractCode} αποθηκεύτηκε ως προσχέδιο.`
                        : `Η σύμβαση ${createdContract.contractCode} καταχωρήθηκε και το ποσό δεσμεύτηκε.`}
                    </p>
                    <p className="text-xs text-[#a6b85c] mt-1 font-mono">
                      {createdContract.quantity} × {createdContract.modelName} • Κόστος:{' '}
                      {formatCurrency(createdContract.totalCost)} • Κατάσταση:{' '}
                      {CONTRACT_STATUS_LABELS[createdContract.status]}
                    </p>
                  </div>
                </div>
              )}

              {modelsError && (
                <div className="mb-6 p-4 border border-[#d9482b]/70 bg-[#2a100c] text-[#f08a73] text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{modelsError}</span>
                </div>
              )}

              {!modelsLoading && !modelsError && models.length === 0 && (
                <div className="mb-6 p-4 border border-[#c9b97a]/60 bg-[#1d1a0e] text-[#e3d49a] text-sm flex items-center justify-between gap-3">
                  <span>Δεν υπάρχουν ενεργά μοντέλα στον κατάλογο.</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('/catalog')}
                    className="px-3 py-1.5 border border-[#c9b97a]/60 hover:border-[#c9b97a] text-xs"
                  >
                    Μετάβαση στον Κατάλογο
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                  <label
                    htmlFor="modelId"
                    className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                  >
                    <Plane className="w-3.5 h-3.5" />
                    Μοντέλο Αεροσκάφους *
                  </label>
                  <select
                    id="modelId"
                    name="modelId"
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                    disabled={modelsLoading || models.length === 0}
                    data-testid="model-select"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] focus:outline-none focus:border-[#a6b85c] disabled:opacity-50"
                  >
                    <option value="" className="bg-[#11150e]">
                      {modelsLoading ? 'Φόρτωση καταλόγου...' : '— Επιλέξτε μοντέλο —'}
                    </option>
                    {models.map((m) => (
                      <option key={m.id} value={m.id} className="bg-[#11150e]">
                        {m.manufacturer} — {m.name} ({formatCurrency(m.unitCost)} / μονάδα)
                      </option>
                    ))}
                  </select>
                  {fieldErrors.modelId && (
                    <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.modelId}</p>
                  )}
                  {selectedModel && (
                    <p className="mt-1.5 text-xs text-[#8b9479] font-mono">
                      {[
                        selectedModel.aircraftType,
                        selectedModel.year,
                        selectedModel.maxSpeed ? `${selectedModel.maxSpeed} km/h` : null,
                        selectedModel.rangeKm ? `εμβέλεια ${selectedModel.rangeKm} km` : null,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="quantity"
                      className="block text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                    >
                      Ποσότητα *
                    </label>
                    <input
                      id="quantity"
                      name="quantity"
                      type="number"
                      min={1}
                      max={MAX_QUANTITY}
                      step={1}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      data-testid="quantity-input"
                      className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                    />
                    {fieldErrors.quantity && (
                      <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.quantity}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="deliveryDeadline"
                      className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Προθεσμία Παράδοσης *
                    </label>
                    <input
                      id="deliveryDeadline"
                      name="deliveryDeadline"
                      type="date"
                      min={minDeadline}
                      value={deliveryDeadline}
                      onChange={(e) => setDeliveryDeadline(e.target.value)}
                      data-testid="delivery-deadline-input"
                      className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                    />
                    {fieldErrors.deliveryDeadline && (
                      <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.deliveryDeadline}</p>
                    )}
                  </div>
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
                    data-testid="contract-notes-input"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] text-sm focus:outline-none focus:border-[#a6b85c]"
                    placeholder="π.χ. Ενίσχυση 114 Πτέρυγας Μάχης"
                  />
                  <div className="flex justify-between mt-1">
                    {fieldErrors.notes ? (
                      <p className="text-xs text-[#f08a73]">{fieldErrors.notes}</p>
                    ) : (
                      <span />
                    )}
                    <span className="text-xs text-[#8b9479] font-mono">{notes.length}/255</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#2b3324] flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="px-4 py-2.5 border border-[#2b3324] bg-[#141a0f] hover:border-[#7d8f3f] text-sm text-[#d9d6c0] transition-colors"
                  >
                    Ακύρωση
                  </button>
                  <button
                    type="button"
                    onClick={() => submit(true)}
                    disabled={submitting !== null}
                    data-testid="save-draft-btn"
                    className="flex items-center gap-2 px-4 py-2.5 border border-[#c9b97a]/60 bg-[#1d1a0e] hover:border-[#c9b97a] disabled:opacity-50 text-sm text-[#e3d49a] transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {submitting === 'draft' ? 'Αποθήκευση...' : 'Αποθήκευση ως Προσχέδιο'}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting !== null}
                    data-testid="submit-contract-btn"
                    className="flex items-center gap-2 px-6 py-2.5 bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 text-[#0a0d09] font-bold text-sm tracking-wide transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    {submitting === 'final' ? 'Υποβολή...' : 'Οριστική Υποβολή'}
                  </button>
                </div>
              </form>
            </div>

            {/* Σύνοψη κόστους έναντι διαθέσιμου κονδυλίου */}
            <aside className="relative border border-[#2b3324] bg-[#11150e] p-6 h-fit" data-testid="cost-summary">
              <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#2b3324]">
                <Calculator className="w-5 h-5 text-[#8fbf4a]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#ece6c4]">
                  Σύνοψη Κόστους
                </h3>
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#8b9479]">Κόστος μονάδας</dt>
                  <dd className="font-mono text-[#ece6c4]">
                    {selectedModel ? formatCurrency(selectedModel.unitCost) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#8b9479]">Ποσότητα</dt>
                  <dd className="font-mono text-[#ece6c4]">{quantityIsValid ? parsedQuantity : '—'}</dd>
                </div>
                <div className="flex justify-between gap-3 pt-3 border-t border-[#2b3324]">
                  <dt className="font-semibold text-[#c9b97a]">Συνολικό κόστος</dt>
                  <dd className="font-mono font-bold text-[#ece6c4]" data-testid="total-cost">
                    {totalCost !== null ? formatCurrency(totalCost) : '—'}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 pt-4 border-t border-[#2b3324]">
                <p className="text-xs uppercase tracking-wider text-[#c9b97a] mb-3">
                  Προϋπολογισμός {currentYear}
                </p>

                {budgetLoading ? (
                  <p className="flex items-center gap-2 text-xs text-[#8b9479]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Φόρτωση...
                  </p>
                ) : !budget ? (
                  <div className="text-xs text-[#e3d49a] space-y-2" data-testid="no-budget-warning">
                    <p>Δεν υπάρχει καταχωρημένος προϋπολογισμός για το {currentYear}.</p>
                    <p className="text-[#8b9479]">Επιτρέπεται μόνο αποθήκευση ως προσχέδιο.</p>
                  </div>
                ) : (
                  <dl className="space-y-3 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#8b9479]">Διαθέσιμο υπόλοιπο</dt>
                      <dd className="font-mono text-[#ece6c4]" data-testid="available-balance">
                        {formatCurrency(budget.availableBalance)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#8b9479]">Υπόλοιπο μετά</dt>
                      <dd
                        className={`font-mono font-bold ${exceedsBudget ? 'text-[#f08a73]' : 'text-[#8fbf4a]'}`}
                        data-testid="remaining-after"
                      >
                        {remainingAfter !== null ? formatCurrency(remainingAfter) : '—'}
                      </dd>
                    </div>
                  </dl>
                )}

                {exceedsBudget && (
                  <p
                    className="mt-4 p-3 border border-[#d9482b]/70 bg-[#2a100c] text-xs text-[#f08a73] flex items-start gap-2"
                    data-testid="exceeds-budget-warning"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Το κόστος υπερβαίνει το διαθέσιμο κονδύλι. Επιτρέπεται μόνο αποθήκευση ως προσχέδιο.
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
};
