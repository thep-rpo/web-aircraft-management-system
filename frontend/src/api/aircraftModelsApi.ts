import api from './axiosClient';
import type {
  AircraftModel,
  AircraftModelFilters,
  AircraftModelRequest,
} from '../types/aircraftModel';

// Fetches aircraft models from the backend, with optional search and filter query params
export const fetchAircraftModels = async (
  filters: AircraftModelFilters = {}
): Promise<AircraftModel[]> => {
  // Build query parameters only for filters that have a value
  const params: Record<string, string | boolean> = {};
  if (filters.search?.trim()) {
    params.search = filters.search.trim();
  }
  if (filters.aircraftType?.trim()) {
    params.aircraftType = filters.aircraftType.trim();
  }
  if (filters.activeOnly) {
    params.activeOnly = true;
  }

  // Calls GET /api/models with the query string
  const response = await api.get<AircraftModel[]>('/models', { params });
  return response.data;
};

// Creates a new aircraft model (POST /api/models) — requires PROCUREMENT_OFFICER role
export const createAircraftModel = async (
  payload: AircraftModelRequest
): Promise<AircraftModel> => {
  const response = await api.post<AircraftModel>('/models', payload);
  return response.data;
};

// Updates an existing aircraft model by ID (PUT /api/models/{id})
export const updateAircraftModel = async (
  id: number,
  payload: AircraftModelRequest
): Promise<AircraftModel> => {
  const response = await api.put<AircraftModel>(`/models/${id}`, payload);
  return response.data;
};

// Deletes an aircraft model by ID (DELETE /api/models/{id})
export const deleteAircraftModel = async (id: number): Promise<void> => {
  await api.delete(`/models/${id}`);
};