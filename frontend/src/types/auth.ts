import type { UserRole } from './dashboard';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthUser {
  token: string;
  userId: number;
  username: string;
  role: UserRole | null;
  roleDescription: string;
  isRoleAdmin: boolean;
  isSystemAdmin: boolean;
  mustChangePassword: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface MessageResponse {
  message: string;
}