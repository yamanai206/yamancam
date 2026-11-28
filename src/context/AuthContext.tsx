import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppUser, ROLE_PERMISSIONS, UserRole } from '../types/auth';
import { supabase } from '../lib/supabase';

interface AuthContextValue {
  user: AppUser | null;
  users: AppUser[]; // للاستخدام في لوحة الإدارة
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
    // جلب الجلسة الحالية عند التحميل
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) fetchUserRole(session.user);
      else setIsLoading(false);
    });

    // الاستماع لتغيرات تسجيل الدخول
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) fetchUserRole(session.user);
      else {
        setUser(null);
        setIsLoading(false);
      }
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (supabaseUser: any) => {
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('id', supabaseUser.id)
      .single();

    setUser({
      id: supabaseUser.id,
      email: supabaseUser.email!,
      name: supabaseUser.user_metadata?.name || supabaseUser.email!.split('@')[0],
      role: (data?.role as UserRole) || 'viewer',
      passwordHash: '', // لم يعد مستخدماً
      createdAt: supabaseUser.created_at,
    });
    setIsLoading(false);
    
    if (data?.role === 'admin') fetchAllUsers();
  };

  const fetchAllUsers = async () => {
    // في بيئة حقيقية، تحتاج إلى استدعاء دالة خلفية لجلب كل المستخدمين مع أدوارهم،
    // لكننا سنبقيها فارغة مؤقتاً لتجنب التعقيد.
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

  const addUser = async () => ({ ok: false, error: 'يتطلب إعداد دالة خلفية' });
  const removeUser = async () => {};
  const changeRole = async () => {};

  return (
    <AuthContext.Provider
      value={{
        user, users, isLoading,
        login, logout, hasPermission, isAdmin: user?.role === 'admin',
        addUser, removeUser, changeRole,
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