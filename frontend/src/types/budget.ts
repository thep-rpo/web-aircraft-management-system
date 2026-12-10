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

export interface ApiErrorResponse {
  errorCode: string;
  message: string;
  details?: Record<string, string>;
}