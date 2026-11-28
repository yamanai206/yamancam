import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppUser, ROLE_PERMISSIONS, UserRole } from '../types/auth';

const AUTH_KEY = 'yamancam_auth_user_v1';
const USERS_KEY = 'yamancam_users_v1';

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ⚠️ DEMO ONLY — these seed users exist only on first load.
// Change credentials immediately via the Users panel or by clearing localStorage.
const SEED_PASSWORDS: Record<string, string> = {
  'admin@yamancam.local': 'Admin@2026',
  'inspector@yamancam.local': 'Inspect@2026',
};

const SEED_USERS: Array<Omit<AppUser, 'passwordHash'>> = [
  { id: 'u-admin',   name: 'System Admin', email: 'admin@yamancam.local',     role: 'admin',     createdAt: new Date().toISOString() },
  { id: 'u-inspect', name: 'Site Inspector', email: 'inspector@yamancam.local', role: 'inspector', createdAt: new Date().toISOString() },
];

async function buildSeedUsers(): Promise<AppUser[]> {
  return Promise.all(
    SEED_USERS.map(async (u) => ({
      ...u,
      passwordHash: await sha256(SEED_PASSWORDS[u.email] || 'changeme'),
    }))
  );
}

async function loadUsers(): Promise<AppUser[]> {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* corrupted — reseed */ }
  const seeded = await buildSeedUsers();
  try { localStorage.setItem(USERS_KEY, JSON.stringify(seeded)); } catch {}
  return seeded;
}

interface AuthContextValue {
  user: AppUser | null;
  users: AppUser[];
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  hasPermission: (perm: string) => boolean;
  isAdmin: boolean;
  addUser: (data: { name: string; email: string; password: string; role: UserRole }) => Promise<{ ok: boolean; error?: string }>;
  removeUser: (id: string) => void;
  changeRole: (id: string, role: UserRole) => void;
  changePassword: (id: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const loaded = await loadUsers();
      setUsers(loaded);
      try {
        const raw = localStorage.getItem(AUTH_KEY);
        if (raw) {
          const cached = JSON.parse(raw) as AppUser;
          const fresh = loaded.find((u) => u.id === cached.id);
          if (fresh) setUser(fresh);
        }
      } catch {}
      setIsLoading(false);
    })();
  }, []);

  const persistUsers = (next: AppUser[]) => {
    setUsers(next);
    try { localStorage.setItem(USERS_KEY, JSON.stringify(next)); } catch {}
  };

  const login: AuthContextValue['login'] = async (email, password) => {
    const normalized = email.trim().toLowerCase();
    const target = users.find((u) => u.email.toLowerCase() === normalized);
    if (!target) return { ok: false, error: 'البريد الإلكتروني غير مسجل.' };
    const hash = await sha256(password);
    if (hash !== target.passwordHash) return { ok: false, error: 'كلمة المرور غير صحيحة.' };
    setUser(target);
    try { localStorage.setItem(AUTH_KEY, JSON.stringify(target)); } catch {}
    return { ok: true };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(AUTH_KEY);
  };

  const hasPermission = (perm: string): boolean => {
    if (!user) return false;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    return perms.includes('*') || perms.includes(perm);
  };

  const addUser: AuthContextValue['addUser'] = async ({ name, email, password, role }) => {
    const normalized = email.trim().toLowerCase();
    if (!name.trim()) return { ok: false, error: 'الاسم مطلوب.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, error: 'البريد الإلكتروني غير صالح.' };
    if (password.length < 8) return { ok: false, error: 'كلمة المرور يجب ألا تقل عن 8 أحرف.' };
    if (users.some((u) => u.email.toLowerCase() === normalized)) return { ok: false, error: 'البريد مستخدم مسبقاً.' };

    const newUser: AppUser = {
      id: `u-${Date.now()}`,
      name: name.trim(),
      email: normalized,
      role,
      passwordHash: await sha256(password),
      createdAt: new Date().toISOString(),
    };
    persistUsers([...users, newUser]);
    return { ok: true };
  };

  const removeUser = (id: string) => {
    if (user?.id === id) return;
    persistUsers(users.filter((u) => u.id !== id));
  };

  const changeRole = (id: string, role: UserRole) => {
    if (user?.id === id && role !== 'admin') return; // prevent self-demotion
    persistUsers(users.map((u) => (u.id === id ? { ...u, role } : u)));
  };

  const changePassword = async (id: string, newPassword: string) => {
    if (newPassword.length < 8) return;
    const hash = await sha256(newPassword);
    persistUsers(users.map((u) => (u.id === id ? { ...u, passwordHash: hash } : u)));
  };

  return (
    <AuthContext.Provider
      value={{
        user, users, isLoading,
        login, logout, hasPermission, isAdmin: user?.role === 'admin',
        addUser, removeUser, changeRole, changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}