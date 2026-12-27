import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CreateContractPage } from './CreateContractPage';
import { fetchAircraftModels } from '../api/aircraftModelsApi';
import { budgetApi } from '../api/budgetApi';
import { contractApi } from '../api/contractApi';
import type { AircraftModel } from '../types/aircraftModel';
import type { BudgetOverviewResponse } from '../types/budget';
import type { ContractResponse } from '../types/contract';

vi.mock('../api/aircraftModelsApi', () => ({
  fetchAircraftModels: vi.fn(),
}));

vi.mock('../api/budgetApi', () => ({
  budgetApi: {
    getBudgetByFiscalYear: vi.fn(),
  },
}));

vi.mock('../api/contractApi', () => ({
  contractApi: {
    createContract: vi.fn(),
  },
}));

const CURRENT_YEAR = new Date().getFullYear();
const NEXT_YEAR_DATE = `${CURRENT_YEAR + 1}-06-30`;
const officer = { username: 'admin_procurement', role: 'PROCUREMENT_OFFICER' as const };

const mockModels: AircraftModel[] = [
  {
    id: 2,
    name: 'F-16V Block 70/72',
    manufacturer: 'Lockheed Martin',
    unitCost: 70000000,
    aircraftType: 'Multirole',
    year: 2020,
    maxSpeed: 2120,
    crewCapacity: 1,
    rangeKm: 4220,
    armament: null,
    active: true,
    createdAt: '2026-01-01T00:00:00',
    updatedAt: '2026-01-01T00:00:00',
  },
];

const mockBudget: BudgetOverviewResponse = {
  id: 1,
  fiscalYear: CURRENT_YEAR,
  initialAmount: 300000000,
  reservedAmount: 0,
  availableBalance: 300000000,
  approvalDate: null,
  createdAt: '2026-01-01T00:00:00',
  updatedAt: '2026-01-01T00:00:00',
  logs: [],
};

const createdContract = (overrides: Partial<ContractResponse> = {}): ContractResponse => ({
  id: 1,
  contractCode: `CTR-${CURRENT_YEAR}-00001`,
  modelId: 2,
  modelName: 'F-16V Block 70/72',
  manufacturer: 'Lockheed Martin',
  quantity: 2,
  deliveredQuantity: 0,
  unitCost: 70000000,
  totalCost: 140000000,
  deliveryDeadline: NEXT_YEAR_DATE,
  status: 'ACTIVE_PENDING_DELIVERY',
  budgetFiscalYear: CURRENT_YEAR,
  createdAt: '2026-01-01T00:00:00',
  ...overrides,
});

const renderPage = async () => {
  render(<CreateContractPage onNavigate={vi.fn()} currentUser={officer} />);
  await waitFor(() => expect(screen.getByTestId('model-select')).not.toBeDisabled());
};

const fillForm = (quantity: string, deadline = NEXT_YEAR_DATE) => {
  fireEvent.change(screen.getByTestId('model-select'), { target: { value: '2' } });
  fireEvent.change(screen.getByTestId('quantity-input'), { target: { value: quantity } });
  fireEvent.change(screen.getByTestId('delivery-deadline-input'), { target: { value: deadline } });
};

describe('CreateContractPage (T-206)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchAircraftModels).mockResolvedValue(mockModels);
    vi.mocked(budgetApi.getBudgetByFiscalYear).mockResolvedValue(mockBudget);
  });

  afterEach(() => {
    cleanup();
  });

  it('μπλοκάρει την πρόσβαση σε μη εξουσιοδοτημένο ρόλο', () => {
    render(
      <CreateContractPage
        onNavigate={vi.fn()}
        currentUser={{ username: 'eng1', role: 'FLEET_ENGINEER' }}
      />
    );

    expect(screen.getByText(/Μη εξουσιοδοτημένη πρόσβαση/i)).toBeInTheDocument();
    expect(fetchAircraftModels).not.toHaveBeenCalled();
  });

  it('φορτώνει μόνο ενεργά μοντέλα και υπολογίζει αυτόματα το κόστος έναντι του budget', async () => {
    await renderPage();
    expect(fetchAircraftModels).toHaveBeenCalledWith({ activeOnly: true });
    expect(budgetApi.getBudgetByFiscalYear).toHaveBeenCalledWith(CURRENT_YEAR);

    fillForm('2');

    expect(screen.getByTestId('total-cost')).toHaveTextContent(/140\.000\.000/);
    expect(screen.getByTestId('available-balance')).toHaveTextContent(/300\.000\.000/);
    expect(screen.getByTestId('remaining-after')).toHaveTextContent(/160\.000\.000/);
    expect(screen.queryByTestId('exceeds-budget-warning')).not.toBeInTheDocument();
  });

  it('οριστική υποβολή στέλνει draft=false και εμφανίζει επιτυχία', async () => {
    vi.mocked(contractApi.createContract).mockResolvedValueOnce(createdContract());
    await renderPage();

    fillForm('2');
    fireEvent.click(screen.getByTestId('submit-contract-btn'));

    await waitFor(() => expect(screen.getByTestId('contract-success-banner')).toBeInTheDocument());
    expect(contractApi.createContract).toHaveBeenCalledWith({
      modelId: 2,
      quantity: 2,
      deliveryDeadline: NEXT_YEAR_DATE,
      draft: false,
      notes: null,
    });
    expect(screen.getByTestId('contract-success-banner')).toHaveTextContent(`CTR-${CURRENT_YEAR}-00001`);
    // Ανανέωση υπολοίπου μετά τη δέσμευση
    expect(budgetApi.getBudgetByFiscalYear).toHaveBeenCalledTimes(2);
  });

  it('μπλοκάρει την οριστική υποβολή όταν το κόστος υπερβαίνει το κονδύλι, αλλά επιτρέπει προσχέδιο', async () => {
    vi.mocked(contractApi.createContract).mockResolvedValueOnce(
      createdContract({ status: 'DRAFT', budgetFiscalYear: null, quantity: 5, totalCost: 350000000 })
    );
    await renderPage();

    fillForm('5'); // 350M > 300M
    expect(screen.getByTestId('exceeds-budget-warning')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('submit-contract-btn'));
    expect(await screen.findByTestId('contract-error-banner')).toBeInTheDocument();
    expect(contractApi.createContract).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('save-draft-btn'));
    await waitFor(() => expect(screen.getByTestId('contract-success-banner')).toHaveTextContent(/προσχέδιο/i));
    expect(contractApi.createContract).toHaveBeenCalledWith(expect.objectContaining({ draft: true, quantity: 5 }));
  });

  it('χωρίς προϋπολογισμό τρέχοντος έτους επιτρέπει μόνο προσχέδιο', async () => {
    vi.mocked(budgetApi.getBudgetByFiscalYear).mockRejectedValueOnce(new Error('404'));
    await renderPage();

    expect(await screen.findByTestId('no-budget-warning')).toBeInTheDocument();

    fillForm('1');
    fireEvent.click(screen.getByTestId('submit-contract-btn'));

    expect(await screen.findByTestId('contract-error-banner')).toHaveTextContent(/προσχέδιο/i);
    expect(contractApi.createContract).not.toHaveBeenCalled();
  });

  it('απορρίπτει παρελθοντική προθεσμία και μηδενική ποσότητα', async () => {
    await renderPage();

    fillForm('0', '2020-01-01');
    fireEvent.click(screen.getByTestId('submit-contract-btn'));

    expect(await screen.findByText(/μεταξύ 1 και 500/i)).toBeInTheDocument();
    expect(screen.getByText(/μελλοντική ημερομηνία/i)).toBeInTheDocument();
    expect(contractApi.createContract).not.toHaveBeenCalled();
  });
});
