import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, Download, DollarSign, AlertCircle } from 'lucide-react';
import { apiFetch, convertIdrToMyr, formatRupiah } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function ProfitabilityModule() {
  const { lang } = useLanguage();
  const { formatPrice, currency, rate } = useCurrency();
  const [data, setData] = useState({ byPackage: [], summary: { totalIncome: 0, totalExpense: 0, netCash: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProfitability = useCallback(async ({ silent = false } = {}) => {
    try {
      const res = await apiFetch('/analytics/profitability');
      if (res.success) {
        setData(res.data);
        setError('');
      }
    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfitability();
  }, [loadProfitability]);

  useAutoRefresh(() => loadProfitability({ silent: true }), { intervalMs: 30000 });

  const exportCsv = () => {
    const rows = [
      ['Paket Wisata', 'Total Booking', 'Total Pax', 'Omzet Kotor (IDR)', 'Omzet Kotor (RM)', 'Kas Terkumpul (IDR)', 'Kas Terkumpul (RM)', 'Piutang (IDR)', 'Piutang (RM)'],
      ...data.byPackage.map((p) => [
        p.package_name,
        p.booking_count,
        p.total_pax,
        p.gross_revenue,
        convertIdrToMyr(p.gross_revenue, rate).toFixed(2),
        p.collected_cash,
        convertIdrToMyr(p.collected_cash, rate).toFixed(2),
        p.receivables,
        convertIdrToMyr(p.receivables, rate).toFixed(2)
      ])
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daloka-profitability-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            {lang === 'id' ? 'Laporan Laba Rugi & Performa Paket' : 'Trip Profitability & Package Performance'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'id'
              ? 'Analisis omzet kotor, kas masuk terkumpul, piutang, dan arus kas bersih.'
              : 'Analyze gross revenue, collected cash, receivables, and net cash flow.'}
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <span className="text-xs font-bold text-slate-500 uppercase">Total Kas Masuk</span>
          <p className="text-2xl font-black text-emerald-700 mt-2">
            {formatPrice(data.summary?.totalIncome || 0, lang)}
          </p>
          {currency === 'RM' && (
            <span className="text-[11px] text-slate-400">{formatRupiah(data.summary?.totalIncome || 0, lang)}</span>
          )}
        </div>
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <span className="text-xs font-bold text-slate-500 uppercase">Total Pengeluaran</span>
          <p className="text-2xl font-black text-rose-600 mt-2">
            {formatPrice(data.summary?.totalExpense || 0, lang)}
          </p>
          {currency === 'RM' && (
            <span className="text-[11px] text-slate-400">{formatRupiah(data.summary?.totalExpense || 0, lang)}</span>
          )}
        </div>
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <span className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-amber-600" />
            Laba / Saldo Bersih
          </span>
          <p
            className={`text-2xl font-black mt-2 ${
              (data.summary?.netCash || 0) >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatPrice(data.summary?.netCash || 0, lang)}
          </p>
          {currency === 'RM' && (
            <span className="text-[11px] text-slate-400">{formatRupiah(data.summary?.netCash || 0, lang)}</span>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
              <th className="pb-3 px-3">Paket Wisata</th>
              <th className="pb-3 px-3 text-center">Booking</th>
              <th className="pb-3 px-3 text-center">Total Pax</th>
              <th className="pb-3 px-3 text-right">Omzet Kotor</th>
              <th className="pb-3 px-3 text-right">Sudah Dibayar</th>
              <th className="pb-3 px-3 text-right">Piutang</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-400">
                  Loading...
                </td>
              </tr>
            ) : data.byPackage.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-400">
                  Belum ada data paket.
                </td>
              </tr>
            ) : (
              data.byPackage.map((p) => (
                <tr key={p.package_id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 font-bold text-slate-900">{p.package_name}</td>
                  <td className="py-3 px-3 text-center font-semibold">{p.booking_count}</td>
                  <td className="py-3 px-3 text-center font-semibold">{p.total_pax} pax</td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">
                    {formatPrice(p.gross_revenue, lang)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-emerald-700">
                    {formatPrice(p.collected_cash, lang)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-amber-600">
                    {formatPrice(p.receivables, lang)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

