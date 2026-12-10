import api from './axiosClient';
import type { BudgetResponse, CreateBudgetRequest } from '../types/budget';

export async function createBudget(
  payload: CreateBudgetRequest
): Promise<BudgetResponse> {
  const response = await api.post<BudgetResponse>('/budgets', payload);
  return response.data;
}