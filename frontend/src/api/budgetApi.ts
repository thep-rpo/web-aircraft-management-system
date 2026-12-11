import api from './axiosClient';
import type {
  BudgetOverviewResponse,
  BudgetResponse,
  CreateBudgetRequest,
} from '../types/budget';

export async function createBudget(
  payload: CreateBudgetRequest
): Promise<BudgetResponse> {
  const response = await api.post<BudgetResponse>('/budgets', payload);
  return response.data;
}

export async function getAllBudgets(): Promise<BudgetOverviewResponse[]> {
  const response = await api.get<BudgetOverviewResponse[]>('/budgets');
  return response.data;
}

export async function getBudgetByFiscalYear(
  fiscalYear: number
): Promise<BudgetOverviewResponse> {
  const response = await api.get<BudgetOverviewResponse>(`/budgets/${fiscalYear}`);
  return response.data;
}

export const budgetApi = {
  createBudget,
  getAllBudgets,
  getBudgetByFiscalYear,
};