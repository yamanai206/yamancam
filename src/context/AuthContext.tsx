import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppUser, ROLE_PERMISSIONS, UserRole } from '../types/auth';
import { supabase } from '../lib/supabase';

interface AuthContextValue {
  user: AppUser | null;
  users: AppUser[];
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
  isAdmin: boolean;
  addUser: (data: { name: string; email: string; password: string; role: UserRole }) => Promise<{ ok: boolean; error?: string }>;
  removeUser: (id: string) => Promise<void>;
  changeRole: (id: string, role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const timeoutId = setTimeout(() => {
      if (isMounted && isLoading) setIsLoading(false);
    }, 5000);

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) fetchUserRole(session.user);
      else if (isMounted) setIsLoading(false);
    }).finally(() => clearTimeout(timeoutId));

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) fetchUserRole(session.user);
      else if (isMounted) {
        setUser(null);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      authListener.subscription.unsubscribe();
    };
  }, []);

  const fetchUserRole = async (supabaseUser: any) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('id', supabaseUser.id)
        .maybeSingle();

      if (error) throw error;

      const newUser = {
        id: supabaseUser.id,
        email: supabaseUser.email!,
        name: supabaseUser.user_metadata?.name || supabaseUser.email!.split('@')[0],
        role: (data?.role as UserRole) || 'viewer',
        passwordHash: '',
        createdAt: supabaseUser.created_at,
      };

      setUser(newUser);
      
      // إذا كان أدمن، اجلب قائمة المستخدمين
      if (newUser.role === 'admin') {
        fetchAllUsers();
      }
    } catch (err) {
      console.error(err);
      setUser({
        id: supabaseUser.id,
        email: supabaseUser.email!,
        name: supabaseUser.email!.split('@')[0],
        role: 'viewer',
        passwordHash: '',
        createdAt: supabaseUser.created_at,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error('Failed to fetch users', err);
    }
  };

  const login: AuthContextValue['login'] = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  const hasPermission = (perm: string): boolean => {
    if (!user) return false;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    return perms.includes('*') || perms.includes(perm);
  };

  const addUser: AuthContextValue['addUser'] = async (data) => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) return { ok: false, error: result.error };
      
      await fetchAllUsers(); // تحديث القائمة
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err.message };
    }
  };

  const removeUser = async (id: string) => {
    try {
      await fetch('/api/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      await fetchAllUsers();
    } catch (err) {
      console.error(err);
    }
  };

  const changeRole = async (id: string, role: UserRole) => {
    try {
      await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, role }),
      });
      await fetchAllUsers();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, users, isLoading, login, logout, hasPermission, isAdmin: user?.role === 'admin', addUser, removeUser, changeRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}