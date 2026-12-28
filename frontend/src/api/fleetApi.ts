import axiosClient from './axiosClient';
import type { FleetAircraftResponse, FleetInductionRequest } from '../types/fleet';

export async function inductAircraft(
  payload: FleetInductionRequest
): Promise<FleetAircraftResponse> {
  const { data } = await axiosClient.post<FleetAircraftResponse>('/fleet', payload);
  return data;
}