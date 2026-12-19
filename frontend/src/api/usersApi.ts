import api from './axiosClient';
import type { CreateUserPayload, ManagedUser, RoleOption } from '../types/users';

export async function fetchUsers(): Promise<ManagedUser[]> {
  const response = await api.get<ManagedUser[]>('/users');
  return response.data;
}

export async function fetchAvailableRoles(): Promise<RoleOption[]> {
  const response = await api.get<RoleOption[]>('/users/roles');
  return response.data;
}

export async function createUser(payload: CreateUserPayload): Promise<ManagedUser> {
  const response = await api.post<ManagedUser>('/users', payload);
  return response.data;
}