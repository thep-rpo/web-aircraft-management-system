import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Plane,
  Shield,
} from 'lucide-react';
import {
  fetchAircraftModels,
  createAircraftModel,
  updateAircraftModel,
  deleteAircraftModel,
} from '../api/aircraftModelsApi';
import type { AircraftModel, AircraftModelRequest } from '../types/aircraftModel';
import type { UserRole } from '../types/dashboard';

interface AircraftCatalogPageProps {
  currentUser: { username: string; role: UserRole } | null;
  onBack: () => void;
}

interface ModelFormState {
  name: string;
  manufacturer: string;
  unitCost: string;
  aircraftType: string;
  year: string;
  maxSpeed: string;
  crewCapacity: string;
  rangeKm: string;
  armament: string;
  active: boolean;
}

// Holds an optional validation message for each individual form field
type FieldErrors = Partial<Record<keyof ModelFormState, string>>;

const CURRENT_YEAR = new Date().getFullYear();

const EMPTY_FORM: ModelFormState = {
  name: '',
  manufacturer: '',
  unitCost: '',
  aircraftType: '',
  year: '',
  maxSpeed: '',
  crewCapacity: '1',
  rangeKm: '',
  armament: '',
  active: true,
};

/** Πάνελ με αιχμηρές γωνίες και "γωνιακά σημάδια στόχευσης" (ίδιο με το HomePage.tsx). */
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

// Extracts a readable error message from Axios / Spring Boot API responses
const getApiErrorMessage = (err: unknown, fallback: string): string => {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const res = (err as { response?: { data?: { message?: string }; status?: number } }).response;
    if (res?.data?.message) return res.data.message;
    if (res?.status === 403) {
      return 'Δεν έχετε δικαίωμα για αυτή την ενέργεια (απαιτείται Αξιωματικός Προμηθειών).';
    }
    if (res?.status === 409) {
      return 'Η ενέργεια απορρίφθηκε λόγω διπλοεγγραφής ή σύνδεσης με ενεργή σύμβαση/αεροσκάφος.';
    }
  }
  return fallback;
};

export const AircraftCatalogPage: React.FC<AircraftCatalogPageProps> = ({
  currentUser,
  onBack,
}) => {
  // Only Procurement Officers can create, edit, or delete catalog models
  const canManage = currentUser?.role === 'PROCUREMENT_OFFICER';

  // List & loading state
  const [models, setModels] = useState<AircraftModel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & filter state
  const [search, setSearch] = useState<string>('');
  const [aircraftType, setAircraftType] = useState<string>('');
  const [activeOnly, setActiveOnly] = useState<boolean>(false);

  // Success banner only (no red connection error banner on page load)
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingModel, setEditingModel] = useState<AircraftModel | null>(null);
  const [form, setForm] = useState<ModelFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Delete confirmation modal state
  const [modelToDelete, setModelToDelete] = useState<AircraftModel | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  // Loads aircraft models from GET /api/models using the current filters
  const loadModels = async () => {
    try {
      setLoading(true);
      const data = await fetchAircraftModels({ search, aircraftType, activeOnly });
      setModels(data);
    } catch {
      // Keep the table clean instead of showing a red connection banner
      setModels([]);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch when filter toggles change or on initial mount
  useEffect(() => {
    loadModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aircraftType, activeOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadModels();
  };

  // Opens modal in Create mode
  const openCreateModal = () => {
    setEditingModel(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
    setIsFormOpen(true);
  };

  // Opens modal in Edit mode pre-filled with the selected model
  const openEditModal = (model: AircraftModel) => {
    setEditingModel(model);
    setForm({
      name: model.name,
      manufacturer: model.manufacturer,
      unitCost: String(model.unitCost),
      aircraftType: model.aircraftType ?? '',
      year: model.year != null ? String(model.year) : '',
      maxSpeed: model.maxSpeed != null ? String(model.maxSpeed) : '',
      crewCapacity: model.crewCapacity != null ? String(model.crewCapacity) : '',
      rangeKm: model.rangeKm != null ? String(model.rangeKm) : '',
      armament: model.armament ?? '',
      active: model.active,
    });
    setFieldErrors({});
    setFormError(null);
    setIsFormOpen(true);
  };

  // Updates a single input value and clears its inline error message
  const updateField = <K extends keyof ModelFormState>(
    key: K,
    value: ModelFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  // Shared validation rules used for BOTH Create and Edit modals
  const validateAndBuildPayload = (): AircraftModelRequest | null => {
    const errors: FieldErrors = {};

    const trimmedName = form.name.trim();
    if (!trimmedName) {
      errors.name = 'Το όνομα του μοντέλου είναι υποχρεωτικό.';
    } else if (trimmedName.length > 100) {
      errors.name = 'Μέγιστο μήκος 100 χαρακτήρες.';
    }

    const trimmedManufacturer = form.manufacturer.trim();
    if (!trimmedManufacturer) {
      errors.manufacturer = 'Ο κατασκευαστής είναι υποχρεωτικός.';
    } else if (trimmedManufacturer.length > 100) {
      errors.manufacturer = 'Μέγιστο μήκος 100 χαρακτήρες.';
    }

    const cost = Number(form.unitCost);
    if (!form.unitCost || Number.isNaN(cost)) {
      errors.unitCost = 'Το κόστος μονάδας είναι υποχρεωτικό.';
    } else if (cost < 1000) {
      errors.unitCost = 'Το κόστος πρέπει να είναι τουλάχιστον 1.000 €.';
    } else if (cost > 5000000000) {
      errors.unitCost = 'Το κόστος δεν μπορεί να υπερβαίνει τα 5.000.000.000 €.';
    }

    if (form.aircraftType.trim().length > 50) {
      errors.aircraftType = 'Μέγιστο μήκος 50 χαρακτήρες.';
    }

    if (form.year.trim()) {
      const yearNum = Number(form.year);
      if (!Number.isInteger(yearNum) || yearNum < 1950 || yearNum > CURRENT_YEAR) {
        errors.year = `Το έτος πρέπει να είναι ακέραιος από 1950 έως ${CURRENT_YEAR}.`;
      }
    }

    if (form.maxSpeed.trim()) {
      const speedNum = Number(form.maxSpeed);
      if (!Number.isInteger(speedNum) || speedNum < 100 || speedNum > 6000) {
        errors.maxSpeed = 'Η ταχύτητα πρέπει να είναι από 100 έως 6.000 km/h.';
      }
    }

    if (form.crewCapacity.trim()) {
      const crewNum = Number(form.crewCapacity);
      if (!Number.isInteger(crewNum) || crewNum < 1 || crewNum > 10) {
        errors.crewCapacity = 'Το πλήρωμα πρέπει να είναι από 1 έως 10 άτομα.';
      }
    }

    if (form.rangeKm.trim()) {
      const rangeNum = Number(form.rangeKm);
      if (!Number.isInteger(rangeNum) || rangeNum < 100 || rangeNum > 25000) {
        errors.rangeKm = 'Η εμβέλεια πρέπει να είναι από 100 έως 25.000 km.';
      }
    }

    if (form.armament.trim().length > 1000) {
      errors.armament = 'Μέγιστο μήκος 1.000 χαρακτήρες.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return null;
    }

    return {
      name: trimmedName,
      manufacturer: trimmedManufacturer,
      unitCost: cost,
      aircraftType: form.aircraftType.trim() || undefined,
      year: form.year.trim() ? Number(form.year) : undefined,
      maxSpeed: form.maxSpeed.trim() ? Number(form.maxSpeed) : undefined,
      crewCapacity: form.crewCapacity.trim() ? Number(form.crewCapacity) : undefined,
      rangeKm: form.rangeKm.trim() ? Number(form.rangeKm) : undefined,
      armament: form.armament.trim() || undefined,
      active: form.active,
    };
  };

  // Handles Create or Update submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const payload = validateAndBuildPayload();
    if (!payload) return;

    try {
      setSubmitting(true);
      if (editingModel) {
        await updateAircraftModel(editingModel.id, payload);
        setSuccessMsg(`Το μοντέλο "${payload.name}" ενημερώθηκε επιτυχώς.`);
      } else {
        await createAircraftModel(payload);
        setSuccessMsg(`Το μοντέλο "${payload.name}" προστέθηκε στον κατάλογο.`);
      }
      setIsFormOpen(false);
      await loadModels();
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, 'Αποτυχία αποθήκευσης μοντέλου. Ελέγξτε τα πεδία.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Handles confirmed deletion of a model
  const handleConfirmDelete = async () => {
    if (!modelToDelete) return;
    setDeleteError(null);
    setSuccessMsg(null);

    try {
      setDeleting(true);
      await deleteAircraftModel(modelToDelete.id);
      setSuccessMsg(`Το μοντέλο "${modelToDelete.name}" διαγράφηκε επιτυχώς.`);
      setModelToDelete(null);
      await loadModels();
    } catch (err) {
      setDeleteError(
        getApiErrorMessage(
          err,
          'Δεν είναι δυνατή η διαγραφή του μοντέλου (ενδέχεται να συνδέεται με ενεργή σύμβαση ή αεροσκάφος).'
        )
      );
    } finally {
      setDeleting(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('el-GR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 2,
    }).format(amount);

  const inputClass = (hasError?: string) =>
    `w-full px-3 py-2 bg-[#0c0f09] border text-sm text-[#ece6c4] placeholder:text-[#5c654d] focus:outline-none ${
      hasError
        ? 'border-[#d9482b] focus:border-[#d9482b]'
        : 'border-[#2b3324] focus:border-[#a6b85c]'
    }`;

  return (
    <div
      className="min-h-screen bg-[#0a0d09] text-[#d9d6c0]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(125,143,63,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(125,143,63,0.045) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    >
      {/* Header matching HomePage.tsx */}
      <header className="sticky top-0 z-10 border-b border-[#2b3324] bg-[#0d110a]/95 backdrop-blur">
        {/* λωρίδα ταυτότητας */}
        <div className="h-1 w-full bg-[repeating-linear-gradient(135deg,#7d8f3f_0,#7d8f3f_10px,#0d110a_10px,#0d110a_20px)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 bg-[#141a0f] border border-[#2b3324] hover:border-[#7d8f3f] text-[#ece6c4] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a6b85c]"
              title="Επιστροφή στην Αρχική"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="p-2 bg-[#1a2013] border border-[#7d8f3f] shrink-0">
              <Shield className="w-5 h-5 text-[#a6b85c]" />
            </div>
            <div>
              <h1 className="font-bold text-sm lg:text-base tracking-wide uppercase text-[#ece6c4] leading-tight">
                Κατάλογος Μοντέλων Αεροσκαφών
              </h1>
              <p className="text-[11px] text-[#8b9479] leading-tight mt-0.5">
                Διαχείριση προμηθειών &amp; τεχνικών χαρακτηριστικών (US-AP-07..10)
              </p>
            </div>
          </div>

          {canManage && (
            <button
              data-testid="add-model-btn"
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2 bg-[#7d8f3f] hover:bg-[#93a64a] text-[#0a0d09] font-bold text-sm tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6c4]"
            >
              <Plus className="w-4 h-4" />
              Νέο Μοντέλο
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {successMsg && (
          <div className="p-4 border border-[#7d8f3f] border-l-4 border-l-[#8fbf4a] bg-[#1a2013] text-[#ece6c4] text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#8fbf4a] shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button
              onClick={() => setSuccessMsg(null)}
              className="text-[#8b9479] hover:text-[#ece6c4]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search & Filters */}
        <Panel className="p-4">
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#8b9479] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Αναζήτηση ανά όνομα ή κατασκευαστή..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#0c0f09] border border-[#2b3324] text-sm text-[#ece6c4] placeholder:text-[#5c654d] focus:outline-none focus:border-[#a6b85c]"
              />
            </div>

            <input
              type="text"
              placeholder="Τύπος (π.χ. Multirole)"
              value={aircraftType}
              onChange={(e) => setAircraftType(e.target.value)}
              className="px-3 py-2 bg-[#0c0f09] border border-[#2b3324] text-sm text-[#ece6c4] placeholder:text-[#5c654d] focus:outline-none focus:border-[#a6b85c] w-48"
            />

            <label className="flex items-center gap-2 text-sm text-[#d9d6c0] cursor-pointer">
              <input
                type="checkbox"
                checked={activeOnly}
                onChange={(e) => setActiveOnly(e.target.checked)}
                className="accent-[#7d8f3f]"
              />
              Μόνο ενεργά
            </label>

            <button
              type="submit"
              className="px-4 py-2 bg-[#1a2013] border border-[#7d8f3f] hover:bg-[#28311d] text-sm font-medium text-[#ece6c4] transition-colors"
            >
              Αναζήτηση
            </button>
          </form>
        </Panel>

        {/* Models Table */}
        <Panel className="overflow-hidden">
          {loading ? (
            <div className="text-center py-16 text-[#8b9479] font-mono text-sm">
              Φόρτωση μοντέλων αεροσκαφών...
            </div>
          ) : models.length === 0 ? (
            <div className="text-center py-16 text-[#8b9479] text-sm">
              <Plane className="w-8 h-8 text-[#4a5530] mx-auto mb-3" />
              Δεν βρέθηκαν μοντέλα αεροσκαφών με τα επιλεγμένα κριτήρια.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#0c0f09] text-[#8b9479] border-b border-[#2b3324] text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Μοντέλο</th>
                    <th className="px-5 py-3">Κατασκευαστής</th>
                    <th className="px-5 py-3">Τύπος</th>
                    <th className="px-5 py-3">Κόστος Μονάδας</th>
                    <th className="px-5 py-3">Έτος</th>
                    <th className="px-5 py-3">Πλήρωμα</th>
                    <th className="px-5 py-3">Ταχύτητα / Εμβέλεια</th>
                    <th className="px-5 py-3">Κατάσταση</th>
                    {canManage && <th className="px-5 py-3 text-right">Ενέργειες</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2b3324]/70">
                  {models.map((model) => (
                    <tr key={model.id} className="hover:bg-[#1a2013]/60 transition-colors">
                      <td className="px-5 py-4 font-semibold text-[#ece6c4]">{model.name}</td>
                      <td className="px-5 py-4 text-[#d9d6c0]">{model.manufacturer}</td>
                      <td className="px-5 py-4 text-[#8b9479]">{model.aircraftType || '—'}</td>
                      <td className="px-5 py-4 text-[#8fbf4a] font-mono font-medium">
                        {formatCurrency(model.unitCost)}
                      </td>
                      <td className="px-5 py-4 font-mono text-[#d9d6c0]">{model.year ?? '—'}</td>
                      <td className="px-5 py-4 font-mono text-[#d9d6c0]">{model.crewCapacity ?? '—'}</td>
                      <td className="px-5 py-4 font-mono text-[#d9d6c0]">
                        {model.maxSpeed ? `${model.maxSpeed} km/h` : '—'} /{' '}
                        {model.rangeKm ? `${model.rangeKm} km` : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block px-2 py-0.5 text-xs border ${
                            model.active
                              ? 'bg-[#1a2013] text-[#8fbf4a] border-[#4a5530]'
                              : 'bg-[#0c0f09] text-[#8b9479] border-[#2b3324]'
                          }`}
                        >
                          {model.active ? 'Ενεργό' : 'Ανενεργό'}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openEditModal(model)}
                            className="p-1.5 bg-[#141a0f] border border-[#2b3324] hover:border-[#a6b85c] text-[#d9d6c0] hover:text-[#ece6c4] transition-colors"
                            title="Επεξεργασία"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setDeleteError(null);
                              setModelToDelete(model);
                            }}
                            className="p-1.5 bg-[#141a0f] border border-[#2b3324] hover:border-[#d9482b] text-[#d9d6c0] hover:text-[#f08a73] transition-colors"
                            title="Διαγραφή"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </main>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Panel className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#2b3324]">
              <h2 className="text-lg font-bold text-[#ece6c4] uppercase tracking-wide">
                {editingModel ? 'Τροποποίηση Μοντέλου' : 'Νέο Μοντέλο Αεροσκάφους'}
              </h2>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-[#8b9479] hover:text-[#ece6c4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 border border-[#d9482b]/60 border-l-4 border-l-[#d9482b] bg-[#3a1510]/60 text-[#f08a73] text-sm">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Όνομα Μοντέλου *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    className={inputClass(fieldErrors.name)}
                    placeholder="π.χ. Rafale F4"
                  />
                  {fieldErrors.name && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Κατασκευαστής *
                  </label>
                  <input
                    type="text"
                    value={form.manufacturer}
                    onChange={(e) => updateField('manufacturer', e.target.value)}
                    className={inputClass(fieldErrors.manufacturer)}
                    placeholder="π.χ. Dassault Aviation"
                  />
                  {fieldErrors.manufacturer && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.manufacturer}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Κόστος Μονάδας (€) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      form.unitCost
                        ? new Intl.NumberFormat('el-GR').format(Number(form.unitCost))
                        : ''
                    }
                    onChange={(e) => {
                      const rawDigits = e.target.value.replace(/\D/g, '');
                      updateField('unitCost', rawDigits);
                    }}
                    className={`${inputClass(fieldErrors.unitCost)} font-mono`}
                    placeholder="π.χ. 115000000"
                  />
                  {fieldErrors.unitCost && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.unitCost}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Τύπος Αεροσκάφους
                  </label>
                  <input
                    type="text"
                    value={form.aircraftType}
                    onChange={(e) => updateField('aircraftType', e.target.value)}
                    className={inputClass(fieldErrors.aircraftType)}
                    placeholder="π.χ. Multirole"
                  />
                  {fieldErrors.aircraftType && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.aircraftType}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Έτος (1950–{CURRENT_YEAR})
                  </label>
                  <input
                    type="number"
                    value={form.year}
                    onChange={(e) => updateField('year', e.target.value)}
                    className={`${inputClass(fieldErrors.year)} font-mono`}
                    placeholder={`π.χ. ${CURRENT_YEAR}`}
                  />
                  {fieldErrors.year && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.year}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Μέγιστη Ταχύτητα (100–6000 km/h)
                  </label>
                  <input
                    type="number"
                    value={form.maxSpeed}
                    onChange={(e) => updateField('maxSpeed', e.target.value)}
                    className={`${inputClass(fieldErrors.maxSpeed)} font-mono`}
                  />
                  {fieldErrors.maxSpeed && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.maxSpeed}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Θέσεις Πληρώματος (1–10)
                  </label>
                  <input
                    type="number"
                    value={form.crewCapacity}
                    onChange={(e) => updateField('crewCapacity', e.target.value)}
                    className={`${inputClass(fieldErrors.crewCapacity)} font-mono`}
                  />
                  {fieldErrors.crewCapacity && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.crewCapacity}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[#8b9479] mb-1">
                    Εμβέλεια (100–25000 km)
                  </label>
                  <input
                    type="number"
                    value={form.rangeKm}
                    onChange={(e) => updateField('rangeKm', e.target.value)}
                    className={`${inputClass(fieldErrors.rangeKm)} font-mono`}
                  />
                  {fieldErrors.rangeKm && (
                    <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.rangeKm}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#8b9479] mb-1">Οπλισμός</label>
                <textarea
                  rows={2}
                  value={form.armament}
                  onChange={(e) => updateField('armament', e.target.value)}
                  className={inputClass(fieldErrors.armament)}
                  placeholder="π.χ. Meteor, MICA, SCALP"
                />
                {fieldErrors.armament && (
                  <p className="text-xs text-[#f08a73] mt-1">{fieldErrors.armament}</p>
                )}
              </div>

              <label className="flex items-center gap-2 text-sm text-[#d9d6c0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => updateField('active', e.target.checked)}
                  className="accent-[#7d8f3f]"
                />
                Ενεργό στον κατάλογο
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#2b3324]">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-[#141a0f] border border-[#2b3324] hover:border-[#7d8f3f] text-sm text-[#ece6c4]"
                >
                  Ακύρωση
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#7d8f3f] hover:bg-[#93a64a] disabled:opacity-50 text-sm font-bold text-[#0a0d09]"
                >
                  {submitting ? 'Αποθήκευση...' : 'Αποθήκευση'}
                </button>
              </div>
            </form>
          </Panel>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {modelToDelete && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <Panel className="w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-[#ece6c4] mb-2">
              Επιβεβαίωση Διαγραφής
            </h2>
            <p className="text-sm text-[#8b9479] mb-4">
              Είστε σίγουροι ότι θέλετε να διαγράψετε το μοντέλο{' '}
              <span className="font-semibold text-[#ece6c4]">{modelToDelete.name}</span>{' '}
              ({modelToDelete.manufacturer});
            </p>
            {deleteError && (
              <div className="mb-4 p-3 border border-[#d9482b]/60 border-l-4 border-l-[#d9482b] bg-[#3a1510]/60 text-[#f08a73] text-xs">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setModelToDelete(null)}
                className="px-4 py-2 bg-[#141a0f] border border-[#2b3324] hover:border-[#7d8f3f] text-sm text-[#ece6c4]"
              >
                Ακύρωση
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 bg-[#d9482b] hover:bg-[#e5593c] disabled:opacity-50 text-sm font-bold text-white"
              >
                {deleting ? 'Διαγραφή...' : 'Διαγραφή'}
              </button>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
};