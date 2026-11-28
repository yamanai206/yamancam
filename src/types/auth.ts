export type UserRole = 'admin' | 'inspector' | 'viewer';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string; // SHA-256 (demo only — see AuthContext)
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
  viewer: ['project.read', 'report.export'],
};

export const ROLE_LABELS_AR: Record<UserRole, string> = {
  admin: 'مدير النظام',
  inspector: 'مفتش',
  viewer: 'مشاهد',
};

export const ROLE_LABELS_EN: Record<UserRole, string> = {
  admin: 'Administrator',
  inspector: 'Inspector',
  viewer: 'Viewer',
};