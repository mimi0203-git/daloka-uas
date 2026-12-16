import React, { useState, useEffect } from 'react';
import { History, Search, RefreshCw } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function ActivityLogsModule() {
  const { lang } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchLogs = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch('/activity-logs?limit=100');
      if (res.success) setLogs(res.data || []);
    } catch {
      // silent
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  useAutoRefresh(() => fetchLogs({ silent: true }), { intervalMs: 30000 });

  const filtered = logs.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.user_name?.toLowerCase().includes(q) ||
      l.action?.toLowerCase().includes(q) ||
      l.module?.toLowerCase().includes(q) ||
      l.target_label?.toLowerCase().includes(q) ||
      l.details?.toLowerCase().includes(q)
    );
  });

  const badgeColor = (action) => {
    switch (action) {
      case 'CREATE':
        return 'bg-emerald-100 text-emerald-800';
      case 'PAYMENT':
        return 'bg-sky-100 text-sky-800';
      case 'DELETE':
        return 'bg-rose-100 text-rose-800';
      case 'LOGIN':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-amber-100 text-amber-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-sky-600" />
            {lang === 'id' ? 'Activity Log & Audit Trail' : 'Activity Log & Audit Trail'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'id'
              ? 'Riwayat aktivitas login, pembayaran, dan perubahan data oleh tim.'
              : 'Audit trail of logins, payments, and data updates by staff.'}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={lang === 'id' ? 'Filter aktivitas...' : 'Filter logs...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            type="button"
            onClick={fetchLogs}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
              <th className="pb-3 px-3">Waktu</th>
              <th className="pb-3 px-3">User</th>
              <th className="pb-3 px-3">Aksi</th>
              <th className="pb-3 px-3">Modul / Target</th>
              <th className="pb-3 px-3">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-slate-400">
                  Loading...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-slate-400">
                  {lang === 'id' ? 'Belum ada catatan aktivitas.' : 'No activity logs yet.'}
                </td>
              </tr>
            ) : (
              filtered.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                    {new Date(l.created_at || l.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 font-bold text-slate-900">{l.user_name}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeColor(l.action)}`}>
                      {l.action}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-slate-700 uppercase text-[11px]">{l.module}</span>
                    {l.target_label && (
                      <span className="block text-[11px] text-sky-700 font-bold">{l.target_label}</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-600">{l.details || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

