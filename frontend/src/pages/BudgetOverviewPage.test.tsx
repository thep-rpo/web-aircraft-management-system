import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { BudgetOverviewPage } from './BudgetOverviewPage';
import { budgetApi } from '../api/budgetApi';
import type { BudgetOverviewResponse } from '../types/budget';

vi.mock('../api/budgetApi', () => ({
  budgetApi: {
    getAllBudgets: vi.fn(),
    getBudgetByFiscalYear: vi.fn(),
  },
}));

const mockBudgets: BudgetOverviewResponse[] = [
  {
    id: 1,
    fiscalYear: 2026,
    initialAmount: 5000000,
    reservedAmount: 1000000,
    availableBalance: 4000000,
    approvalDate: '2026-01-10',
    createdAt: '2026-01-10T10:00:00',
    updatedAt: '2026-01-10T10:00:00',
    logs: [
      {
        id: 10,
        actionType: 'BUDGET_CREATED',
        amountDelta: 5000000,
        oldAmount: 0,
        newAmount: 5000000,
        notes: 'Ετήσιος προϋπολογισμός 2026',
        createdAt: '2026-01-10T10:00:00',
      },
    ],
  },
];

describe('BudgetOverviewPage (T-113)', () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('εμφανίζει μήνυμα σύνδεσης όταν δεν υπάρχει συνδεδεμένος χρήστης', () => {
    render(<BudgetOverviewPage onNavigate={mockNavigate} currentUser={null} />);

    expect(screen.getByText(/Απαιτείται Σύνδεση/i)).toBeInTheDocument();
    expect(budgetApi.getAllBudgets).not.toHaveBeenCalled();
  });

  it('μπλοκάρει την πρόσβαση σε μη εξουσιοδοτημένο ρόλο (π.χ. FLEET_ENGINEER)', () => {
    render(
      <BudgetOverviewPage
        onNavigate={mockNavigate}
        currentUser={{ username: 'eng1', role: 'FLEET_ENGINEER' }}
      />
    );

    expect(screen.getByText(/Μη Εξουσιοδοτημένη Πρόσβαση/i)).toBeInTheDocument();
    expect(budgetApi.getAllBudgets).not.toHaveBeenCalled();
  });

  it('φορτώνει και εμφανίζει τα οικονομικά στοιχεία και το Audit Log για PROCUREMENT_OFFICER', async () => {
    vi.mocked(budgetApi.getAllBudgets).mockResolvedValueOnce(mockBudgets);

    render(
      <BudgetOverviewPage
        onNavigate={mockNavigate}
        currentUser={{ username: 'admin_procurement', role: 'PROCUREMENT_OFFICER' }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Οικονομική Επισκόπηση Προϋπολογισμού/i)).toBeInTheDocument();
    });

    expect(screen.getByText('20%')).toBeInTheDocument();
    expect(screen.getByText(/Ετήσιος προϋπολογισμός 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/Καταχώρηση Προϋπολογισμού/i)).toBeInTheDocument();
  });

  it('εμφανίζει μηδενική κατάσταση (0,00 €) όταν δεν υπάρχουν καταχωρημένα κονδύλια', async () => {
    vi.mocked(budgetApi.getAllBudgets).mockResolvedValueOnce([]);

    render(
      <BudgetOverviewPage
        onNavigate={mockNavigate}
        currentUser={{ username: 'admin_procurement', role: 'PROCUREMENT_OFFICER' }}
      />
    );

    await waitFor(() => {
      const zeroAmounts = screen.getAllByText(/0,00\s*€/i);
      expect(zeroAmounts).toHaveLength(4);
    });
  });
});