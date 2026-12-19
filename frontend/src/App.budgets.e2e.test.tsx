import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { App } from './App';
import { budgetApi } from './api/budgetApi';

const mockLogin = vi.fn();
let mockCurrentUser: {
  username: string;
  role: string;
  isRoleAdmin: boolean;
  isSystemAdmin: boolean;
  mustChangePassword: boolean;
} | null = null;

vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: mockCurrentUser,
    token: mockCurrentUser ? 'mock.jwt.token' : null,
    isAuthenticated: Boolean(mockCurrentUser),
    sessionNotice: null,
    login: async (credentials: { username: string; password: string }) => {
      await mockLogin(credentials);
      mockCurrentUser = {
        username: credentials.username,
        role: 'PROCUREMENT_OFFICER',
        isRoleAdmin: true,
        isSystemAdmin: false,
        mustChangePassword: false,
      };
      return mockCurrentUser;
    },
    logout: async () => {
      mockCurrentUser = null;
    },
    clearSession: () => {
      mockCurrentUser = null;
    },
    markPasswordChanged: vi.fn(),
    clearSessionNotice: vi.fn(),
  }),
}));

vi.mock('./api/budgetApi', () => ({
  budgetApi: {
    getAllBudgets: vi.fn(),
    getBudgetByFiscalYear: vi.fn(),
    createBudget: vi.fn(),
  },
}));

describe('Budgets E2E User Flow (T-115)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentUser = null;
    window.history.pushState({}, '', '/login');
  });

  afterEach(() => {
    cleanup();
  });

  it('ολοκληρώνει τη διαδρομή Login -> Αρχική Σελίδα -> Επισκόπηση Προϋπολογισμού (/budgets)', async () => {
    mockLogin.mockResolvedValue(undefined);
    vi.mocked(budgetApi.getAllBudgets).mockResolvedValue([
      {
        id: 1,
        fiscalYear: 2026,
        initialAmount: 2500000,
        reservedAmount: 500000,
        availableBalance: 2000000,
        approvalDate: '2026-01-10',
        createdAt: '2026-01-10T09:00:00',
        updatedAt: '2026-01-10T09:00:00',
        logs: [
          {
            id: 1,
            actionType: 'BUDGET_CREATED',
            amountDelta: 2500000,
            oldAmount: 0,
            newAmount: 2500000,
            notes: 'Ετήσιο κονδύλι προμηθειών 2026',
            createdAt: '2026-01-10T09:00:00',
          },
        ],
      },
    ]);

    render(<App />);

    // 1. Οθόνη Login (/login): Συμπλήρωση στοιχείων και υποβολή
    expect(screen.getByText(/Πύλη Εισόδου Στελεχών/i)).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('username-input'), {
      target: { value: 'admin_procurement' },
    });
    fireEvent.change(screen.getByTestId('password-input'), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByTestId('login-submit-btn'));

    // 2. Μετάβαση στην Αρχική Σελίδα (/) και κλικ στην "Επισκόπηση Προϋπολογισμού"
    const navButtons = await screen.findAllByText(/Επισκόπηση Προϋπολογισμού/i);
    expect(window.location.pathname).toBe('/');
    fireEvent.click(navButtons[0]);

    // 3. Φόρτωση σελίδας /budgets με τα οικονομικά στοιχεία και το Audit Log
    await waitFor(() => {
      expect(window.location.pathname).toBe('/budgets');
      expect(screen.getByText(/Οικονομική Επισκόπηση Προϋπολογισμού/i)).toBeInTheDocument();
      expect(screen.getByText('20%')).toBeInTheDocument();
      expect(screen.getByText(/Ετήσιο κονδύλι προμηθειών 2026/i)).toBeInTheDocument();
    });
  });
});