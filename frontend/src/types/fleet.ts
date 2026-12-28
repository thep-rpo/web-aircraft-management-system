export type AircraftStatus =
  | 'FLIGHT_READY'
  | 'PRE_FLIGHT'
  | 'INSPECTION'
  | 'POST_FLIGHT'
  | 'UNSCHEDULED_MAINTENANCE'
  | 'ON_MISSION';

export interface FleetInductionRequest {
  serialNumber: string;
  modelId: number;
  totalFlightHours: number;
  inductionDate: string; // YYYY-MM-DD
  notes?: string | null;
}

export interface FleetAircraftResponse {
  id: number;
  serialNumber: string;
  modelId: number;
  modelName: string;
  manufacturer: string;
  status: AircraftStatus;
  totalFlightHours: number;
  inductionDate: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FleetApiErrorResponse {
  errorCode?: string;
  message?: string;
  details?: Record<string, string>;
}