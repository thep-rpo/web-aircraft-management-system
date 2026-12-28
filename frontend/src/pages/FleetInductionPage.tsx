import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Plane,
  Shield,
} from 'lucide-react';
import { fetchAircraftModels } from '../api/aircraftModelsApi';
import { inductAircraft } from '../api/fleetApi';
import type { AircraftModel } from '../types/aircraftModel';
import type { FleetAircraftResponse, FleetApiErrorResponse } from '../types/fleet';
import type { UserRole } from '../types/dashboard';

interface FleetInductionPageProps {
  currentUser: { username: string; role: UserRole } | null;
  onNavigate: (route: string) => void;
}

interface FormErrors {
  serialNumber?: string;
  modelId?: string;
  totalFlightHours?: string;
  inductionDate?: string;
  notes?: string;
}

const getTodayISO = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const FleetInductionPage: React.FC<FleetInductionPageProps> = ({
  currentUser,
  onNavigate,
}) => {
  const todayISO = getTodayISO();

  const [models, setModels] = useState<AircraftModel[]>([]);
  const [loadingModels, setLoadingModels] = useState<boolean>(true);
  const [modelsError, setModelsError] = useState<string | null>(null);

  const [serialNumber, setSerialNumber] = useState<string>('');
  const [modelId, setModelId] = useState<string>('');
  const [totalFlightHours, setTotalFlightHours] = useState<string>('0');
  const [inductionDate, setInductionDate] = useState<string>(todayISO);
  const [notes, setNotes] = useState<string>('');

  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [inductedAircraft, setInductedAircraft] = useState<FleetAircraftResponse | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const isAuthorized = currentUser?.role === 'FLEET_ENGINEER';

  useEffect(() => {
    if (!isAuthorized) {
      setLoadingModels(false);
      return;
    }

    let isMounted = true;
    const fetchModels = async () => {
      try {
        setLoadingModels(true);
        setModelsError(null);
        const data = await fetchAircraftModels();
        if (isMounted) {
          setModels(data);
        }
      } catch {
        if (isMounted) {
          setModelsError('Αδυναμία φόρτωσης της λίστας μοντέλων αεροσκαφών.');
        }
      } finally {
        if (isMounted) {
          setLoadingModels(false);
        }
      }
    };

    void fetchModels();
    return () => {
      isMounted = false;
    };
  }, [isAuthorized]);

  const validate = (): boolean => {
    const errors: FormErrors = {};

    const trimmedSerial = serialNumber.trim();
    if (!trimmedSerial) {
      errors.serialNumber = 'Ο σειριακός αριθμός (Serial Number) είναι υποχρεωτικός.';
    } else if (trimmedSerial.length > 50) {
      errors.serialNumber = 'Ο σειριακός αριθμός δεν μπορεί να υπερβαίνει τους 50 χαρακτήρες.';
    }

    if (!modelId) {
      errors.modelId = 'Επιλέξτε μοντέλο αεροσκάφους από τη λίστα.';
    }

    const parsedHours = Number(totalFlightHours.replace(',', '.').trim());
    if (!totalFlightHours.trim() || Number.isNaN(parsedHours)) {
      errors.totalFlightHours = 'Εισάγετε έγκυρο αριθμό ωρών πτήσης.';
    } else if (parsedHours < 0) {
      errors.totalFlightHours = 'Οι ώρες πτήσης δεν μπορούν να είναι αρνητικές.';
    }

    if (!inductionDate) {
      errors.inductionDate = 'Η ημερομηνία ένταξης είναι υποχρεωτική.';
    } else if (inductionDate > todayISO) {
      errors.inductionDate = 'Η ημερομηνία ένταξης δεν μπορεί να είναι μελλοντική.';
    }

    if (notes.trim().length > 1000) {
      errors.notes = 'Οι σημειώσεις δεν μπορούν να υπερβαίνουν τους 1000 χαρακτήρες.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);
    setInductedAircraft(null);

    if (!validate()) {
      return;
    }

    const normalizedHours = Number(totalFlightHours.replace(',', '.').trim());

    try {
      setSubmitting(true);
      const result = await inductAircraft({
        serialNumber: serialNumber.trim(),
        modelId: Number(modelId),
        totalFlightHours: normalizedHours,
        inductionDate,
        notes: notes.trim() ? notes.trim() : null,
      });

      setInductedAircraft(result);
      setSerialNumber('');
      setModelId('');
      setTotalFlightHours('0');
      setInductionDate(todayISO);
      setNotes('');
      setFieldErrors({});
    } catch (err) {
      if (axios.isAxiosError<FleetApiErrorResponse>(err)) {
        const status = err.response?.status;
        const data = err.response?.data;

        if (status === 401) {
          setServerError('Η συνεδρία δεν είναι αυθεντικοποιημένη. Συνδεθείτε ξανά.');
        } else if (status === 403) {
          setServerError(
            'Δεν έχετε δικαίωμα ένταξης αεροσκάφους (απαιτείται ρόλος Μηχανικού Στόλου).'
          );
        } else if (status === 409 || data?.errorCode === 'DUPLICATE_SERIAL_NUMBER') {
          setFieldErrors((prev) => ({
            ...prev,
            serialNumber: 'Υπάρχει ήδη αεροσκάφος με αυτό το Serial Number.',
          }));
          setServerError(
            data?.message ||
              `Το αεροσκάφος με Serial Number '${serialNumber.trim()}' είναι ήδη καταχωρημένο στον στόλο.`
          );
        } else if (status === 404) {
          setServerError(data?.message || 'Το επιλεγμένο μοντέλο αεροσκάφους δεν βρέθηκε.');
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
                Διαχείριση Στόλου
              </h1>
              <p className="text-xs text-[#8b9479]">Ένταξη Νέου Αεροσκάφους</p>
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
                Μόνο ο Μηχανικός Στόλου (FLEET_ENGINEER) μπορεί να εντάξει νέο αεροσκάφος στον στόλο.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative border border-[#2b3324] bg-[#11150e] p-6 sm:p-8">
            <span className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t-2 border-l-2 border-[#a6b85c]" />
            <span className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-[#a6b85c]" />

            <div className="flex items-center gap-3 pb-4 mb-6 border-b border-[#2b3324]">
              <Plane className="w-6 h-6 text-[#8fbf4a]" />
              <div>
                <h2 className="text-xl font-bold text-[#ece6c4]">
                  Ένταξη Νέου Αεροσκάφους στον Στόλο
                </h2>
                <p className="text-xs text-[#8b9479]">
                  Καταχώρηση μοναδικού σειριακού αριθμού, μοντέλου και αρχικών στοιχείων ετοιμότητας
                </p>
              </div>
            </div>

            {modelsError && (
              <div
                role="alert"
                className="mb-6 p-4 border border-[#d9482b]/70 border-l-4 border-l-[#d9482b] bg-[#2a100c] text-[#f08a73] text-sm flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{modelsError}</span>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                data-testid="fleet-error-banner"
                className="mb-6 p-4 border border-[#d9482b]/70 border-l-4 border-l-[#d9482b] bg-[#2a100c] text-[#f08a73] text-sm flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {inductedAircraft && (
              <div
                role="status"
                data-testid="fleet-success-banner"
                className="mb-6 p-4 border border-[#7d8f3f] border-l-4 border-l-[#8fbf4a] bg-[#16200f] text-[#d9e8b8] text-sm flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-[#8fbf4a] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Το αεροσκάφος {inductedAircraft.serialNumber} εντάχθηκε επιτυχώς στον στόλο.
                  </p>
                  <p className="text-xs text-[#a6b85c] mt-1 font-mono">
                    ID #{inductedAircraft.id} • Μοντέλο: {inductedAircraft.modelName} • Κατάσταση:{' '}
                    {inductedAircraft.status}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="serialNumber"
                    className="block text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                  >
                    Serial Number *
                  </label>
                  <input
                    id="serialNumber"
                    name="serialNumber"
                    type="text"
                    maxLength={50}
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    data-testid="serial-number-input"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                    placeholder="π.χ. HAF-410"
                  />
                  {fieldErrors.serialNumber && (
                    <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.serialNumber}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="modelId"
                    className="block text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                  >
                    Μοντέλο Αεροσκάφους *
                  </label>
                  <select
                    id="modelId"
                    name="modelId"
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                    disabled={loadingModels || models.length === 0}
                    data-testid="model-select"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] text-sm focus:outline-none focus:border-[#a6b85c] disabled:opacity-50"
                  >
                    <option value="">
                      {loadingModels ? 'Φόρτωση μοντέλων...' : '-- Επιλέξτε μοντέλο --'}
                    </option>
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.manufacturer})
                      </option>
                    ))}
                  </select>
                  {fieldErrors.modelId && (
                    <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.modelId}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="totalFlightHours"
                    className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Συνολικές Ώρες Πτήσης *
                  </label>
                  <input
                    id="totalFlightHours"
                    name="totalFlightHours"
                    type="number"
                    min={0}
                    step="0.1"
                    value={totalFlightHours}
                    onChange={(e) => setTotalFlightHours(e.target.value)}
                    data-testid="flight-hours-input"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                    placeholder="π.χ. 0"
                  />
                  {fieldErrors.totalFlightHours && (
                    <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.totalFlightHours}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inductionDate"
                    className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Ημερομηνία Ένταξης *
                  </label>
                  <input
                    id="inductionDate"
                    name="inductionDate"
                    type="date"
                    max={todayISO}
                    value={inductionDate}
                    onChange={(e) => setInductionDate(e.target.value)}
                    data-testid="induction-date-input"
                    className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] font-mono focus:outline-none focus:border-[#a6b85c]"
                  />
                  {fieldErrors.inductionDate && (
                    <p className="mt-1.5 text-xs text-[#f08a73]">{fieldErrors.inductionDate}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="notes"
                  className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#c9b97a] mb-2"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Σημειώσεις Ένταξης (Προαιρετικό)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  data-testid="fleet-notes-input"
                  className="w-full px-3 py-2.5 bg-[#0c0f09] border border-[#2b3324] text-[#ece6c4] text-sm focus:outline-none focus:border-[#a6b85c]"
                  placeholder="π.χ. Αρχική παράδοση από κατασκευαστή, έτοιμο για επιχειρησιακή χρήση."
                />
                <div className="flex justify-between mt-1">
                  {fieldErrors.notes ? (
                    <p className="text-xs text-[#f08a73]">{fieldErrors.notes}</p>
                  ) : (
                    <span />
                  )}
                  <span className="text-xs text-[#8b9479] font-mono">
                    {notes.length}/1000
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
                  disabled={submitting || loadingModels}
                  data-testid="submit-fleet-btn"
                  className="px-6 py-2.5 bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 text-[#0a0d09] font-bold text-sm tracking-wide transition-colors"
                >
                  {submitting ? 'Καταχώρηση...' : 'Ένταξη Αεροσκάφους'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};