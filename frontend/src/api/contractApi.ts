import api from './axiosClient';
import type { ContractResponse, CreateContractRequest } from '../types/contract';

export async function createContract(
  payload: CreateContractRequest
): Promise<ContractResponse> {
  const response = await api.post<ContractResponse>('/contracts', payload);
  return response.data;
}

export const contractApi = {
  createContract,
};
