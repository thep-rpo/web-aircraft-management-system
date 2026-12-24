// Represents an aircraft model returned by the backend API (GET /api/models)
export interface AircraftModel {
  id: number;
  name: string;
  manufacturer: string;
  unitCost: number;
  aircraftType: string | null;
  year: number | null;
  maxSpeed: number | null;
  crewCapacity: number | null;
  rangeKm: number | null;
  armament: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// Data sent to the backend when creating or updating an aircraft model (POST / PUT)
export interface AircraftModelRequest {
  name: string;
  manufacturer: string;
  unitCost: number;
  aircraftType?: string;
  year?: number;
  maxSpeed?: number;
  crewCapacity?: number;
  rangeKm?: number;
  armament?: string;
  active: boolean;
}

// Optional query filters for GET /api/models
export interface AircraftModelFilters {
  search?: string;
  aircraftType?: string;
  activeOnly?: boolean;
}