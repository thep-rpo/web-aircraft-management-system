export interface CreateBudgetRequest {
  fiscalYear: number;
  initialAmount: number;
  approvalDate?: string | null;
  notes?: string | null;
}

export interface BudgetResponse {
  id: number;
  fiscalYear: number;
  initialAmount: number;
  approvalDate: string | null;
  createdAt: string;
}

export type BudgetActionType =
  | 'BUDGET_CREATED'
  | 'CONTRACT_RESERVED'
  | 'CONTRACT_RELEASED'
  | 'CONTRACT_SETTLED'
  | string;

export interface BudgetLogResponse {
  id: number;
  actionType: BudgetActionType;
  amountDelta: number;
  oldAmount: number;
  newAmount: number;
  referenceId?: number | null;
  createdByUserId?: number | null;
  notes?: string | null;
  createdAt: string;
}

export interface BudgetOverviewResponse {
  id: number;
  fiscalYear: number;
  initialAmount: number;
  reservedAmount: number;
  availableBalance: number;
  approvalDate?: string | null;
  createdAt: string;
  updatedAt: string;
  logs: BudgetLogResponse[];
}

export interface ApiErrorResponse {
  errorCode: string;
  message: string;
  details?: Record<string, string>;
}