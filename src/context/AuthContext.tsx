import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../lib/api';

export type UserRole = 'Owner' | 'Warden';

export interface AuthUser {
  id: string;
  hostelId?: string;
  name: string;
  email: string;
  role: UserRole;
  hostelName: string;
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    hostelName: string;
  }) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ user: AuthUser | null }>('/api/auth/me').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setUser(res.data.user);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    const res = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Login failed.' };
    }
    setUser(res.data.user);
    return { ok: true };
  };

  const register = async (data: {
    name: string;
    email: string;
    password: string;
    hostelName: string;
  }): Promise<AuthResult> => {
    const res = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Registration failed.' };
    }
    setUser(res.data.user);
    return { ok: true };
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
