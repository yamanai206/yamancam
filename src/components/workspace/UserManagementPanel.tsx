import React, { useState } from 'react';
import { UserPlus, Trash2, Shield, KeyRound, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS_AR, ROLE_LABELS_EN, UserRole } from '../../types/auth';
import { useLanguage } from '../../i18n/LanguageContext';

const inputCls =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600';

export const UserManagementPanel: React.FC = () => {
  const { users, user, addUser, removeUser, changeRole, changePassword, isAdmin } = useAuth();
  const { tr, isEn } = useLanguage();
  const labels = isEn ? ROLE_LABELS_EN : ROLE_LABELS_AR;

  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'inspector' as UserRole });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isAdmin) {
    return (
      <div className="flex items-center gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-4">
        <AlertCircle className="w-4 h-4 shrink-0" />
        {tr('هذه الصفحة متاحة لمدير النظام فقط.', 'This page is restricted to administrators.')}
      </div>
    );
  }

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await addUser(form);
      if (!res.ok) setError(res.error || '');
      else setForm({ name: '', email: '', password: '', role: 'inspector' });
    } finally {
      setBusy(false);
    }
  };

  const onResetPassword = async (id: string) => {
    const next = window.prompt(tr('كلمة المرور الجديدة (8 أحرف على الأقل):', 'New password (min 8 chars):'));
    if (!next || next.length < 8) return;
    await changePassword(id, next);
    alert(tr('تم تحديث كلمة المرور.', 'Password updated.'));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-bold text-slate-900">
          {tr('إدارة المستخدمين والصلاحيات', 'Users & Roles Management')}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {tr(
            'أضف مستخدمين وحدد أدوارهم. لا يمكنك حذف حسابك الحالي أو تخفيض دورك.',
            'Add users and assign roles. You cannot delete your own account or demote yourself.'
          )}
        </p>
      </div>

      {/* Add User Form */}
      <form onSubmit={onAdd} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
          <UserPlus className="w-4 h-4" />
          {tr('إضافة مستخدم جديد', 'Add New User')}
        </div>
        {error && (
          <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={inputCls} placeholder={tr('الاسم الكامل', 'Full Name')}
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className={inputCls} dir="ltr" type="email" placeholder="name@example.com"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className={inputCls} dir="ltr" type="password" placeholder={tr('كلمة المرور (8+)', 'Password (8+)')}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className={inputCls} value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
            {(Object.keys(labels) as UserRole[]).map((r) => (
              <option key={r} value={r}>{labels[r]}</option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={busy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md cursor-pointer">
          <UserPlus className="w-3.5 h-3.5" />
          {busy ? tr('جارٍ الحفظ...', 'Saving...') : tr('إضافة المستخدم', 'Add User')}
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="text-start px-3 py-2 font-bold">{tr('الاسم', 'Name')}</th>
              <th className="text-start px-3 py-2 font-bold">{tr('البريد', 'Email')}</th>
              <th className="text-start px-3 py-2 font-bold">{tr('الدور', 'Role')}</th>
              <th className="text-end px-3 py-2 font-bold">{tr('إجراءات', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/60">
                <td className="px-3 py-2.5 font-semibold text-slate-900">
                  {u.name}
                  {u.id === user?.id && (
                    <span className="ml-2 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {tr('أنت', 'You')}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-slate-600 font-mono text-xs" dir="ltr">{u.email}</td>
                <td className="px-3 py-2.5">
                  <select
                    value={u.role}
                    disabled={u.id === user?.id}
                    onChange={(e) => changeRole(u.id, e.target.value as UserRole)}
                    className="text-xs font-semibold rounded-md border border-slate-200 px-2 py-1 bg-white disabled:opacity-50"
                  >
                    {(Object.keys(labels) as UserRole[]).map((r) => (
                      <option key={r} value={r}>{labels[r]}</option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2.5 text-end">
                  <div className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => onResetPassword(u.id)}
                      title={tr('تغيير كلمة المرور', 'Change Password')}
                      className="p-1.5 text-slate-500 hover:text-blue-700 cursor-pointer">
                      <KeyRound className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" disabled={u.id === user?.id}
                      onClick={() => { if (confirm(tr(`حذف ${u.name}؟`, `Delete ${u.name}?`))) removeUser(u.id); }}
                      title={tr('حذف', 'Delete')}
                      className="p-1.5 text-slate-500 hover:text-red-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2">
        <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>
          {tr(
            'ملاحظة أمنية: نظام المصادقة الحالي يعمل في المتصفح فقط. للحماية الفعلية للبيانات، انقل المصادقة إلى Supabase أو خدمة خلفية.',
            'Security note: authentication runs in-browser only. For real data protection, move auth to Supabase or a backend service.'
          )}
        </span>
      </div>
    </div>
  );
};