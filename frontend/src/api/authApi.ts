import api from './axiosClient';
import type { ChangePasswordRequest, MessageResponse } from '../types/auth';

export async function changePassword(
  payload: ChangePasswordRequest
): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>('/auth/change-password', payload);
  return response.data;
}

export async function logoutSession(): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>('/auth/logout');
  return response.data;
}

export async function keepAliveSession(): Promise<MessageResponse> {
  const response = await api.post<MessageResponse>('/auth/session/keep-alive');
  return response.data;
}

export const authApi = {
  changePassword,
  logoutSession,
  keepAliveSession,
};