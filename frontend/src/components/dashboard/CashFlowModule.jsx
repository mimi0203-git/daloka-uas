import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  DollarSign,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react';
import { apiFetch, formatDate, formatRupiah, hasUserPermission, toLocalDateString, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import CurrencyAmountInput from './CurrencyAmountInput';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function CashFlowModule({ user }) {
  const [flows, setFlows] = useState([]);
  const [summary, setSummary] = useState({ totalMasuk: 0, totalKeluar: 0, saldoBersih: 0 });
  const [loading, setLoading] = useState(true);
  const { t, lang } = useLanguage();
  const { formatPrice, currency } = useCurrency();

  // Filters
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: 'MASUK',
    amount: '',
    description: '',
    transaction_date: toLocalDateString()
  });

  const canAdd = hasUserPermission(user, 'cash_flows', 'add');
  const canDelete = hasUserPermission(user, 'cash_flows', 'delete');

  const applyQuickFilter = (type) => {
    setQuickFilter(type);
    const now = new Date();

    if (type === 'all') {
      setStartDate('');
      setEndDate('');
      return;
    }

    if (type === 'this_week') {
      const currentDay = now.getDay();
      const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);

      setStartDate(toLocalDateString(monday));
      setEndDate(toLocalDateString(sunday));
      return;
    }

    if (type === 'last_week') {
      const currentDay = now.getDay();
      const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday - 7);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);

      setStartDate(toLocalDateString(monday));
      setEndDate(toLocalDateString(sunday));
      return;
    }

    if (type === 'this_month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      setStartDate(toLocalDateString(firstDay));
      setEndDate(toLocalDateString(lastDay));
      return;
    }
  };

  const fetchFlows = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await apiFetch(`/cash-flows?${params.toString()}`);
      if (res.success) {
        setFlows(res.data);
        if (res.summary) setSummary(res.summary);
      }
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load cash flow records.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFlows();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [search, startDate, endDate]);

  useAutoRefresh(() => fetchFlows({ silent: true }), { intervalMs: 30000 });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.amount || !formData.description) {
      setErrorMsg('Amount and description are required.');
      emitToast('error', 'Amount and description are required.');
      return;
    }

    try {
      await apiFetch('/cash-flows', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount)
        })
      });
      setSuccessMsg('Cash transaction recorded successfully.');
      emitToast('success', 'Cash transaction recorded successfully.');
      setModalOpen(false);
      setFormData({
        type: 'MASUK',
        amount: '',
        description: '',
        transaction_date: toLocalDateString()
      });
      fetchFlows();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDelete = async (id, desc) => {
    if (!window.confirm(`${t('confirmDeleteCash')} "${desc}"?`)) return;
    try {
      await apiFetch(`/cash-flows/${id}`, { method: 'DELETE' });
      setSuccessMsg('Cash transaction deleted.');
      emitToast('success', 'Cash transaction deleted.');
      fetchFlows();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-amber-200 mb-1">
              <span>{t('restrictedFinancialBadge')}</span>
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              {t('cashFlowModuleTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('cashFlowModuleSubtitle')}
            </p>
          </div>

          {canAdd && (
            <button
              type="button"
              onClick={() => {
                setModalOpen(true);
                setErrorMsg('');
              }}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-sky-600/20 transition flex items-center gap-2 shrink-0 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{t('recordCashBtn')}</span>
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          {/* Quick Filters */}
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => applyQuickFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                quickFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              {t('filterAll')}
            </button>
            <button
              type="button"
              onClick={() => applyQuickFilter('this_week')}
              className={`px-3 py-1.5 rounded-lg transition ${
                quickFilter === 'this_week' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              {t('filterThisWeek')}
            </button>
            <button
              type="button"
              onClick={() => applyQuickFilter('last_week')}
              className={`px-3 py-1.5 rounded-lg transition ${
                quickFilter === 'last_week' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              {t('filterLastWeek')}
            </button>
            <button
              type="button"
              onClick={() => applyQuickFilter('this_month')}
              className={`px-3 py-1.5 rounded-lg transition ${
                quickFilter === 'this_month' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              {t('filterThisMonth')}
            </button>
          </div>

          {/* Search & Custom Date Range */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={t('searchSchedulePlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setQuickFilter('custom');
                  setStartDate(e.target.value);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 text-slate-800"
              />
              <span className="text-slate-400 font-bold">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setQuickFilter('custom');
                  setEndDate(e.target.value);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 text-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('cardCashIn')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-3 truncate">
            {formatPrice(summary.totalMasuk, lang)}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {currency === 'RM' ? formatRupiah(summary.totalMasuk, lang) : t('cardCashInSub')}
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('cardCashOut')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600 mt-3 truncate">
            {formatPrice(summary.totalKeluar, lang)}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {currency === 'RM' ? formatRupiah(summary.totalKeluar, lang) : t('cardCashOutSub')}
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('cardNetBalance')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className={`text-2xl font-black mt-3 truncate ${
            summary.saldoBersih >= 0 ? 'text-slate-900' : 'text-rose-600'
          }`}>
            {formatPrice(summary.saldoBersih, lang)}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {currency === 'RM' ? formatRupiah(summary.saldoBersih, lang) : t('cardNetBalanceSub')}
          </span>
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-4 rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Cash Flow Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-4 px-5">{t('thTransactionDate')}</th>
                <th className="py-4 px-5">{t('thFlowType')}</th>
                <th className="py-4 px-5">{t('thTransactionDesc')}</th>
                <th className="py-4 px-5 text-right">{t('thAmount')}</th>
                <th className="py-4 px-5 text-center">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flows.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400">
                    No cash records found for this period.
                  </td>
                </tr>
              ) : (
                flows.map((f) => {
                  const isMasuk = f.type === 'MASUK';
                  return (
                    <tr key={f.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-slate-700 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDate(f.transaction_date, lang)}</span>
                        </div>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-full text-[10px] ${
                            isMasuk
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {isMasuk ? t('inflowDebit') : t('outflowCredit')}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <p className="font-semibold text-slate-900 leading-snug">
                          {f.description}
                        </p>
                        {f.booking && (
                          <span className="text-[10px] text-sky-700 font-mono">
                            Ref: {f.booking.booking_code}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <span
                          className={`font-black text-sm block ${
                            isMasuk ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {isMasuk ? '+' : '-'}{formatPrice(f.amount, lang)}
                        </span>
                        {currency === 'RM' && (
                          <span className="text-[11px] text-slate-400">
                            {formatRupiah(f.amount, lang)}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(f.id, f.description)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title={t('delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Catat Kas Baru */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {t('modalRecordCashTitle')}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldTransactionType')}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'MASUK' })}
                    className={`py-2 rounded-xl font-bold border transition ${
                      formData.type === 'MASUK'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {t('btnDebitInflow')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'KELUAR' })}
                    className={`py-2 rounded-xl font-bold border transition ${
                      formData.type === 'KELUAR'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {t('btnCreditOutflow')}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldAmountLabel')}</label>
                <CurrencyAmountInput
                  key={modalOpen ? 'cash-modal-open' : 'cash-modal-closed'}
                  value={formData.amount}
                  onChangeIdr={(nextVal) => setFormData({ ...formData, amount: nextVal })}
                  defaultInputCurrency={currency}
                  minIdr={0}
                  placeholderIdr="e.g. 750000"
                  placeholderRm="e.g. 170"
                  lang={lang}
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldDescLabel')}</label>
                <textarea
                  rows="3"
                  placeholder="e.g. Fuel purchase for Bromo Jeep Trip Nov 15..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldDateLabel')}</label>
                <input
                  type="date"
                  value={formData.transaction_date}
                  onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-md shadow-sky-600/20 transition"
                >
                  {t('saveTransactionBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
