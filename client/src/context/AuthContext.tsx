import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiClient, ApiResponse } from '../lib/api';

export type Role = 'SEEKER' | 'OWNER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isBlocked: boolean;
  phone?: string | null;
  createdAt?: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: 'SEEKER' | 'OWNER';
  phone?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

interface AuthResponseData {
  user: User;
  accessToken: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    try {
      const token = await apiClient.refreshSession();
      if (!token) {
        setUser(null);
        return false;
      }

      // Fetch fresh profile with active access token
      const res = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me');
      if (res.data?.user) {
        setUser(res.data.user);
        return true;
      }
      setUser(null);
      return false;
    } catch {
      setUser(null);
      return false;
    }
  }, []);

  // Initial session restoration on application mount
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        await refreshSession();
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [refreshSession]);

  const login = async (input: LoginInput): Promise<void> => {
    const res = await apiClient.post<ApiResponse<AuthResponseData>>('/auth/login', input);
    if (res.data?.accessToken) {
      apiClient.setAccessToken(res.data.accessToken);
    }
    if (res.data?.user) {
      setUser(res.data.user);
    }
  };

  const register = async (input: RegisterInput): Promise<void> => {
    const res = await apiClient.post<ApiResponse<AuthResponseData>>('/auth/register', input);
    if (res.data?.accessToken) {
      apiClient.setAccessToken(res.data.accessToken);
    }
    if (res.data?.user) {
      setUser(res.data.user);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      apiClient.setAccessToken(null);
      setUser(null);
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
    refreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
