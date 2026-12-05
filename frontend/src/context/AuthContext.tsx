import React, { createContext, useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';
import type { User, LoginCredentials, RegisterData } from '../types';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { storage } from '../utils/storage';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<User | null>;
  register: (userData: RegisterData) => Promise<User | null>;
  googleLogin: (idToken: string, phone?: string) => Promise<User | null>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const initAuth = async () => {
      const token = storage.get<string | null>('token', null);
      if (token) {
        try {
          const response = await profileService.getProfile();
          if (response.data && isMounted) {
            setUser(response.data);
            storage.set('user', response.data);
          }
        } catch (error) {
          console.error('Failed to load user profile, token might be invalid', error);
          if (isMounted) {
            setUser(null);
            storage.remove('user');
            storage.remove('token');
          }
        }
      } else {
        if (isMounted) {
          setUser(null);
        }
      }
      if (isMounted) {
        setIsLoading(false);
      }
    };

    initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const persistAuthSession = useCallback(
    (data?: { user: User; token: string } | null): User | null => {
      if (!data) {
        return null;
      }
      setUser(data.user);
      storage.set('user', data.user);
      storage.set('token', data.token);
      return data.user;
    },
    []
  );

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const response = await authService.login(credentials);
      return persistAuthSession(response.data);
    },
    [persistAuthSession]
  );

  const register = useCallback(
    async (userData: RegisterData) => {
      const response = await authService.register(userData);
      return persistAuthSession(response.data);
    },
    [persistAuthSession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (e) {
      console.error('Logout API failed', e);
    } finally {
      setUser(null);
      storage.remove('user');
      storage.remove('token');
    }
  }, []);

  const googleLogin = useCallback(
    async (idToken: string, phone?: string) => {
      const response = await authService.googleLogin(idToken, phone);
      return persistAuthSession(response.data);
    },
    [persistAuthSession]
  );

  const isAuthenticated = useMemo(() => !!user, [user]);

  const contextValue = useMemo(() => ({
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    googleLogin,
    logout
  }), [user, isAuthenticated, isLoading, login, register, googleLogin, logout]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
