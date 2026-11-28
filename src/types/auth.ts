export type UserRole = 'admin' | 'inspector' | 'technician' | 'viewer';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string; // لم يعد مستخدماً في Supabase، لكننا نبقيه لتجنب أخطاء الأنواع
  createdAt: string;
}

/** 🔐 Central permission matrix — add new permissions here only */
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  admin: ['*'],
  inspector: [
    'project.read',
    'project.write',
    'drawing.edit',
    'report.export',
  ],
  technician: [
    'project.read',
    'project.write',
    'drawing.edit',
    // الفني لا يملك صلاحية تصدير التقارير الرسمية (report.export) افتراضياً
  ],
  viewer: ['project.read', 'report.export'],
};

export const ROLE_LABELS_AR: Record<UserRole, string> = {
  admin: 'مدير النظام',
  inspector: 'مفتش',
  technician: 'فني',
  viewer: 'مشاهد',
};

export const ROLE_LABELS_EN: Record<UserRole, string> = {
  admin: 'Administrator',
  inspector: 'Inspector',
  technician: 'Technician',
  viewer: 'Viewer',
};