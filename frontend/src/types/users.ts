export type RoleCode = 'PROCUREMENT_OFFICER' | 'FLEET_ENGINEER' | 'SQUADRON_COMMANDER';

export interface RoleOption {
  id: number;
  code: RoleCode;
  name: string;
}

export interface ManagedUser {
  id: number;
  username: string;
  roleCode: RoleCode | null;
  roleName: string | null;
  roleAdmin: boolean;
  systemAdmin: boolean;
  mustChangePassword: boolean;
  locked: boolean;
  createdAt: string;
}

export interface CreateUserPayload {
  username: string;
  password: string;
  roleCode: string | null;
  roleAdmin: boolean;
  systemAdmin: boolean;
}