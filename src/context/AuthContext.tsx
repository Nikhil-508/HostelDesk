import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type UserRole = 'Owner' | 'Warden';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  hostelName: string;
}

interface StoredUser extends AuthUser {
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (data: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    hostelName: string;
  }) => { ok: boolean; error?: string };
  logout: () => void;
}

const USERS_KEY = 'stayledger_users_v1';
const SESSION_KEY = 'stayledger_session_v1';

const DEFAULT_USERS: StoredUser[] = [
  {
    id: 'u-owner',
    name: 'Hostel Owner',
    email: 'owner@stayledger.com',
    password: 'password123',
    role: 'Owner',
    hostelName: 'StayLedger Residency',
  },
  {
    id: 'u-warden',
    name: 'Chief Warden',
    email: 'warden@stayledger.com',
    password: 'password123',
    role: 'Warden',
    hostelName: 'StayLedger Residency',
  },
];

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<StoredUser[]>(() => {
    const saved = localStorage.getItem(USERS_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_USERS;
      }
    }
    return DEFAULT_USERS;
  });

  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [user]);

  const login = (email: string, password: string) => {
    const found = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    const { password: _, ...safeUser } = found;
    setUser(safeUser);
    return { ok: true };
  };

  const register = (data: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    hostelName: string;
  }) => {
    const exists = users.some(
      (u) => u.email.toLowerCase() === data.email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser: StoredUser = {
      id: `u-${Date.now()}`,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      role: data.role,
      hostelName: data.hostelName.trim() || 'StayLedger Residency',
    };
    setUsers((prev) => [...prev, newUser]);
    const { password: _, ...safeUser } = newUser;
    setUser(safeUser);
    return { ok: true };
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
