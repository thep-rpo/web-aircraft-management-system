import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import api, { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import { logoutSession } from '../api/authApi';
import type { AuthUser, LoginRequest } from '../types/auth';

export type SessionEndReason = 'logout' | 'idle' | 'expired';

const SESSION_NOTICES: Record<SessionEndReason, string> = {
  logout: 'You have been signed out successfully.',
  idle: 'Your session expired due to inactivity. Please sign in again.',
  expired: 'Your session has expired. Please sign in again.',
};

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  sessionNotice: string | null;
  login: (credentials: LoginRequest) => Promise<AuthUser>;
  logout: (reason?: SessionEndReason) => Promise<void>;
  clearSession: (reason?: SessionEndReason) => void;
  markPasswordChanged: () => void;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function loadStoredUser(): AuthUser | null {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!token || !rawUser) return null;
    return JSON.parse(rawUser) as AuthUser;
  } catch {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(loadStoredUser);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const clearSession = useCallback((reason?: SessionEndReason) => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setSessionNotice(reason ? SESSION_NOTICES[reason] : null);
  }, []);

  const logout = useCallback(
    async (reason: SessionEndReason = 'logout'): Promise<void> => {
      const currentToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      try {
        if (currentToken) {
          await logoutSession();
        }
      } catch {
        // Always clear local auth state even if the backend returns 401/503 or is unreachable.
      } finally {
        clearSession(reason);
      }
    },
    [clearSession]
  );

  const markPasswordChanged = useCallback(() => {
    setUser((prevUser) => {
      if (!prevUser) return null;
      const updatedUser: AuthUser = {
        ...prevUser,
        mustChangePassword: false,
      };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      return updatedUser;
    });
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession('expired');
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [clearSession]);

  const login = useCallback(
    async (credentials: LoginRequest): Promise<AuthUser> => {
      const response = await api.post<AuthUser>('/auth/login', credentials);
      const authData = response.data;

      localStorage.setItem(TOKEN_STORAGE_KEY, authData.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authData));

      setSessionNotice(null);
      setToken(authData.token);
      setUser(authData);
      return authData;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        sessionNotice,
        login,
        logout,
        clearSession,
        markPasswordChanged,
        clearSessionNotice,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}