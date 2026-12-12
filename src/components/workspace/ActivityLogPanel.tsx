import React, { useEffect, useState } from 'react';
import { History, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../i18n/LanguageContext';

export const ActivityLogPanel: React.FC = () => {
  const { tr, isEn } = useLanguage();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (!error && data) setLogs(data);
      setLoading(false);
    };
    fetchLogs();
  }, []);

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div>;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center gap-2">
        <History className="w-5 h-5 text-slate-700" />
        <h2 className="font-bold text-slate-800">{tr('سجل النشاطات (آخر 100 عملية)', 'Activity Logs (Last 100 actions)')}</h2>
      </div>
      <table className="w-full text-right text-sm">
        <thead className="bg-slate-100 text-slate-600 text-xs border-b border-slate-200">
          <tr>
            <th className="p-3 font-semibold">{tr('التاريخ', 'Date')}</th>
            <th className="p-3 font-semibold">{tr('المستخدم', 'User')}</th>
            <th className="p-3 font-semibold">{tr('الإجراء', 'Action')}</th>
            <th className="p-3 font-semibold">{tr('التفاصيل', 'Details')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {logs.map((log) => (
            <tr key={log.id} className="hover:bg-slate-50">
              <td className="p-3 text-slate-500 font-mono text-xs" dir="ltr">
                {new Date(log.created_at).toLocaleString(isEn ? 'en-GB' : 'ar-AE')}
              </td>
              <td className="p-3 font-semibold text-slate-800">{log.user_email}</td>
              <td className="p-3 text-blue-700 font-bold">{log.action_type}</td>
              <td className="p-3 text-slate-600">
                {log.target_name} {log.details ? `- ${log.details}` : ''}
              </td>
            </tr>
          ))}
          {logs.length === 0 && (
            <tr><td colSpan={4} className="p-6 text-center text-slate-400">{tr('لا توجد سجلات حتى الآن.', 'No logs yet.')}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
};