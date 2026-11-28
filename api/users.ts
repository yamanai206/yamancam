import { createClient } from '@supabase/supabase-js';

export default async function handler(req: any, res: any) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: 'Server configuration error: Supabase admin credentials missing.' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  // 1. جلب قائمة المستخدمين
  if (req.method === 'GET') {
    try {
      const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();
      if (error) throw error;

      const { data: roles } = await supabaseAdmin.from('user_roles').select('*');
      
      const usersWithRoles = users.map(u => ({
        id: u.id,
        email: u.email,
        name: u.user_metadata?.name || '',
        role: roles?.find(r => r.id === u.id)?.role || 'viewer',
        createdAt: u.created_at,
      }));
      return res.status(200).json(usersWithRoles);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  // 2. إضافة مستخدم جديد
  if (req.method === 'POST') {
    const { name, email, password, role } = req.body;
    try {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name }
      });
      if (error) throw error;

      if (data.user) {
        await supabaseAdmin.from('user_roles').insert({ id: data.user.id, role });
      }
      return res.status(200).json({ ok: true });
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  // 3. حذف مستخدم
  if (req.method === 'DELETE') {
    const { id } = req.body;
    try {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  // 4. تغيير دور مستخدم
  if (req.method === 'PUT') {
    const { id, role } = req.body;
    try {
      const { error } = await supabaseAdmin.from('user_roles').upsert({ id, role });
      if (error) throw error;
      return res.status(200).json({ ok: true });
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}