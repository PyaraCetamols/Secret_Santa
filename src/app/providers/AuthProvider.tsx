import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService, resetDemoEnvironment } from '../../services';
import type { LoginData, SignupData, User } from '../../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  demoUsers: User[];
  login: (data: LoginData) => Promise<User>;
  signup: (data: SignupData) => Promise<User>;
  logout: () => Promise<void>;
  switchDemoUser: (userId: string) => Promise<User>;
  resetDemo: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const [current, demos] = await Promise.all([
        authService.getCurrentUser(),
        authService.listDemoUsers ? authService.listDemoUsers() : Promise.resolve([]),
      ]);
      setUser(current);
      setDemoUsers(demos);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (data: LoginData) => {
    const loggedIn = await authService.login(data.email, data.password);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const signup = useCallback(async (data: SignupData) => {
    const created = await authService.signup(data);
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const switchDemoUser = useCallback(async (userId: string) => {
    if (!authService.switchDemoUser) {
      throw new Error('Demo user switching unavailable.');
    }
    const switched = await authService.switchDemoUser(userId);
    setUser(switched);
    return switched;
  }, []);

  const resetDemo = useCallback(async () => {
    resetDemoEnvironment();
    await refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        demoUsers,
        login,
        signup,
        logout,
        switchDemoUser,
        resetDemo,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
