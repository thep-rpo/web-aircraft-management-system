export type ContractStatus = 'DRAFT' | 'ACTIVE_PENDING_DELIVERY' | 'DELIVERED' | 'CANCELED';

// Data sent to POST /api/contracts
export interface CreateContractRequest {
  modelId: number;
  quantity: number;
  deliveryDeadline: string; // YYYY-MM-DD
  draft: boolean;
  notes?: string | null;
}

// Contract returned by the backend
export interface ContractResponse {
  id: number;
  contractCode: string;
  modelId: number;
  modelName: string;
  manufacturer: string;
  quantity: number;
  deliveredQuantity: number;
  unitCost: number;
  totalCost: number;
  deliveryDeadline: string;
  status: ContractStatus;
  budgetFiscalYear: number | null;
  createdAt: string;
}

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  DRAFT: 'Προσχέδιο',
  ACTIVE_PENDING_DELIVERY: 'Ενεργή - Προς Παράδοση',
  DELIVERED: 'Παραδόθηκε',
  CANCELED: 'Ακυρώθηκε',
};
