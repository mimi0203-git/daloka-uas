import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Calendar,
  Search,
  AlertCircle,
  RefreshCw,
  Download,
  Plus,
  MessageCircle,
  AlertTriangle,
  Users2,
  ArrowUpRight,
  ArrowDownRight,
  Package as PackageIcon
} from 'lucide-react';
import { apiFetch, formatCurrency, formatDate, hasUserPermission, toLocalDateString } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

function buildWhatsAppFollowUpUrl(alertItem, lang, currencyOptions) {
  const phone = (alertItem.whatsapp_number || alertItem.phone_number || '').replace(/[^0-9]/g, '');
  if (!phone) return null;
  const normalized = phone.startsWith('0') ? `62${phone.slice(1)}` : phone;
  const formattedDue = formatCurrency(alertItem.remaining_balance, {
    currency: currencyOptions.currency,
    rate: currencyOptions.rate,
    lang
  });
  const msg =
    lang === 'id'
      ? `Halo ${alertItem.customer_name}, kami dari Daloka Travel menginformasikan tagihan booking *${alertItem.booking_code}* (${alertItem.package_name}) berstatus *${alertItem.payment_status}* dengan sisa pembayaran *${formattedDue}*. Mohon konfirmasi jika sudah melakukan pembayaran. Terima kasih!`
      : `Hello ${alertItem.customer_name}, this is Daloka Travel reminding you about booking *${alertItem.booking_code}* (${alertItem.package_name}) with status *${alertItem.payment_status}* and remaining balance *${formattedDue}*. Please let us know once paid. Thank you!`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
}

export default function DashboardOverview({ user, onNavigateToTab, onViewInvoice }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const { t, lang } = useLanguage();
  const { formatPrice, currency, rate } = useCurrency();

  // Time filter states
  const [quickFilter, setQuickFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const canViewCashFlows = hasUserPermission(user, 'cash_flows', 'view');
  const canViewBookings = hasUserPermission(user, 'bookings', 'view');
  const canCreateBooking = hasUserPermission(user, 'bookings', 'add');
  const canCreateSchedule = hasUserPermission(user, 'schedules', 'add');
  const canCreateCashFlow = hasUserPermission(user, 'cash_flows', 'add');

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
    }
  };

  const fetchStats = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await apiFetch(`/dashboard/stats?${params.toString()}`);
      if (res.success) {
        setStats(res.data);
        setLastUpdated(new Date());
      }
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load stats summary.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useAutoRefresh(() => fetchStats({ silent: true }), { intervalMs: 30000 });

  const filteredRecentBookings = (stats?.recentBookings || []).filter((b) => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    const code = b.booking_code?.toLowerCase() || '';
    const cust = b.customer?.customer_name?.toLowerCase() || '';
    const pkg = b.package?.package_name?.toLowerCase() || '';
    return code.includes(term) || cust.includes(term) || pkg.includes(term);
  });

  const handleExportCsv = () => {
    const rows = [
      ['Booking Code', 'Date', 'Customer', 'Package', 'Pax', 'Total Cost', 'Remaining', 'Payment Status', 'Booking Status'],
      ...filteredRecentBookings.map((b) => [
        b.booking_code,
        b.booking_date ? new Date(b.booking_date).toISOString().slice(0, 10) : '',
        b.customer?.customer_name || '',
        b.package?.package_name || '',
        b.participant_count,
        b.total_cost,
        b.remaining_balance,
        b.payment_status,
        b.booking_status
      ])
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daloka-overview-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Payment breakdown donut math
  const pb = stats?.paymentBreakdown || {
    LUNAS: { count: 0, amount: 0 },
    DP: { count: 0, amount: 0 },
    BELUM_BAYAR: { count: 0, amount: 0 },
    totalReceivables: 0
  };
  const totalPbCount = (pb.LUNAS?.count || 0) + (pb.DP?.count || 0) + (pb.BELUM_BAYAR?.count || 0);
  const lunasPct = totalPbCount > 0 ? Math.round((pb.LUNAS.count / totalPbCount) * 100) : 0;
  const dpPct = totalPbCount > 0 ? Math.round((pb.DP.count / totalPbCount) * 100) : 0;
  const unpaidPct = totalPbCount > 0 ? Math.max(0, 100 - lunasPct - dpPct) : 0;

  const dailyTrend = stats?.dailyTrend || [];
  const maxTrendVal = Math.max(
    1,
    ...dailyTrend.map((d) => Math.max(d.revenue || 0, d.income || 0, d.expense || 0))
  );

  const topPackages = stats?.topPackages || [];
  const maxPkgRev = Math.max(1, ...topPackages.map((p) => p.revenue || 0));

  return (
    <div className="space-y-6">
      {/* Page Title & Filter Bar */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold text-sky-600 uppercase tracking-widest">
              {t('overviewBadge')}
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              {t('overviewTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t('overviewSubtitle')}
              {lastUpdated && (
                <span className="ml-2 inline-flex items-center gap-1.5 text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  • {lang === 'id' ? 'Diperbarui' : 'Updated'} {lastUpdated.toLocaleTimeString()} · Auto 30s
                </span>
              )}
            </p>
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600">
              {[
                { id: 'all', label: t('filterAll') },
                { id: 'this_week', label: t('filterThisWeek') },
                { id: 'last_week', label: t('filterLastWeek') },
                { id: 'this_month', label: t('filterThisMonth') }
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => applyQuickFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    quickFilter === btn.id ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setQuickFilter('custom');
                  setStartDate(e.target.value);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <span className="text-slate-400 font-bold">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setQuickFilter('custom');
                  setEndDate(e.target.value);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {canCreateBooking && (
              <button
                type="button"
                onClick={() => onNavigateToTab('bookings')}
                className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold px-3.5 py-2 rounded-xl shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'id' ? 'Booking Baru' : 'New Booking'}
              </button>
            )}
            {canCreateSchedule && (
              <button
                type="button"
                onClick={() => onNavigateToTab('schedules')}
                className="inline-flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3.5 py-2 rounded-xl border border-indigo-200 transition"
              >
                <Calendar className="w-3.5 h-3.5" />
                {lang === 'id' ? 'Tambah Jadwal' : 'Add Schedule'}
              </button>
            )}
            {canCreateCashFlow && (
              <button
                type="button"
                onClick={() => onNavigateToTab('cash_flows')}
                className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-3.5 py-2 rounded-xl border border-emerald-200 transition"
              >
                <DollarSign className="w-3.5 h-3.5" />
                {lang === 'id' ? 'Catat Kas' : 'Record Cash'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={fetchStats}
              disabled={loading}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-2 rounded-xl transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{lang === 'id' ? 'Refresh' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3 py-2 rounded-xl transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Summary Cards Grid (with Loading Skeletons & RBAC awareness) */}
      {loading && !stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-6 border border-slate-200/90 animate-pulse space-y-4">
              <div className="h-4 bg-slate-200 rounded w-1/2" />
              <div className="h-8 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Total Bookings */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-sky-200 hover:shadow-md transition relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-sky-500" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {t('cardTotalBookings')}
              </span>
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-3.5">
              <p className="text-3xl font-black text-slate-900 tracking-tight">{stats?.totalBookings || 0}</p>
              {stats?.growth?.bookingsPct !== null && stats?.growth?.bookingsPct !== undefined && (
                <span
                  className={`inline-flex items-center text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                    stats.growth.bookingsPct >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {stats.growth.bookingsPct >= 0 ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  {Math.abs(stats.growth.bookingsPct)}%
                </span>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 mt-2.5 pt-2.5 border-t border-slate-100">
              <span>{t('cardActiveBookings')}</span>
              {canViewBookings && (
                <button
                  type="button"
                  onClick={() => onNavigateToTab('bookings')}
                  className="text-sky-600 font-semibold hover:underline"
                >
                  {t('viewDetails')} &rarr;
                </button>
              )}
            </div>
          </div>

          {/* Total Revenue (RBAC: bookings or cash_flows) */}
          {(canViewBookings || canViewCashFlows) && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-emerald-200 hover:shadow-md transition relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {t('cardRevenue')}
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2 mt-3.5">
                <p className="text-2xl font-black text-slate-900 tracking-tight truncate">
                  {formatPrice(stats?.totalRevenue || 0, lang)}
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5 pt-2.5 border-t border-slate-100">
                <span>
                  {lang === 'id' ? 'Piutang:' : 'Receivable:'}{' '}
                  <strong className="text-amber-600">{formatPrice(pb.totalReceivables || 0, lang)}</strong>
                </span>
                {stats?.growth?.revenuePct !== null && stats?.growth?.revenuePct !== undefined && (
                  <span
                    className={`font-bold ${
                      stats.growth.revenuePct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {stats.growth.revenuePct >= 0 ? '+' : ''}
                    {stats.growth.revenuePct}%
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Saldo Kas Bersih (RBAC: cash_flows) */}
          {canViewCashFlows && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-amber-200 hover:shadow-md transition relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {t('cardNetCash')}
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <p
                className={`text-2xl font-black mt-3.5 tracking-tight truncate ${
                  (stats?.saldoBersih || 0) >= 0 ? 'text-slate-900' : 'text-rose-600'
                }`}
              >
                {formatPrice(stats?.saldoBersih || 0, lang)}
              </p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5 pt-2.5 border-t border-slate-100">
                <span className="text-emerald-600 font-semibold">+{formatPrice(stats?.totalIncome || 0, lang)}</span>
                <span className="text-rose-500 font-semibold">-{formatPrice(stats?.totalExpense || 0, lang)}</span>
              </div>
            </div>
          )}

          {/* Ready Schedules & Customers */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-indigo-200 hover:shadow-md transition relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-indigo-500" />
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {t('cardReadySchedules')}
              </span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-black text-slate-900 tracking-tight mt-3.5">
              {stats?.totalReadySchedules || 0}
            </p>
            <div className="flex items-center justify-between text-xs text-slate-500 mt-2.5 pt-2.5 border-t border-slate-100">
              <span>
                {stats?.totalCustomers || 0} {t('cardRegisteredCustomers')}
              </span>
              <button
                type="button"
                onClick={() => onNavigateToTab('schedules')}
                className="text-indigo-600 font-semibold hover:underline"
              >
                {t('viewDetails')} &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Row: Trend Chart + Payment Breakdown Donut + Top Packages */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue & Cash Flow Trend Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'id' ? 'Tren Pendapatan & Arus Kas' : 'Revenue & Cash Flow Trend'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'id'
                  ? 'Perbandingan nilai booking, kas masuk, dan pengeluaran (14 hari aktif terakhir)'
                  : 'Booking revenue vs cash income & expenses (last 14 active days)'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                {lang === 'id' ? 'Omzet Booking' : 'Booking Rev'}
              </span>
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                {lang === 'id' ? 'Kas Masuk' : 'Cash In'}
              </span>
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" />
                {lang === 'id' ? 'Kas Keluar' : 'Cash Out'}
              </span>
            </div>
          </div>

          {dailyTrend.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              {lang === 'id' ? 'Belum ada data transaksi pada periode ini.' : 'No transaction data in this period.'}
            </div>
          ) : (
            <div className="h-52 flex items-end gap-2 sm:gap-3 pt-4 pb-2 overflow-x-auto">
              {dailyTrend.map((d) => {
                const revH = Math.max(4, Math.round((d.revenue / maxTrendVal) * 140));
                const inH = Math.max(4, Math.round((d.income / maxTrendVal) * 140));
                const outH = Math.max(4, Math.round((d.expense / maxTrendVal) * 140));
                return (
                  <div key={d.date} className="flex-1 min-w-[38px] flex flex-col items-center group relative">
                    <div className="hidden group-hover:block absolute -top-2 z-10 bg-slate-900 text-white text-[10px] rounded-xl px-2.5 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                      <p className="font-bold">{d.date}</p>
                      <p className="text-sky-300">Rev: {formatPrice(d.revenue, lang)}</p>
                      <p className="text-emerald-300">In: {formatPrice(d.income, lang)}</p>
                      <p className="text-rose-300">Out: {formatPrice(d.expense, lang)}</p>
                    </div>
                    <div className="flex items-end gap-1 h-36">
                      <div
                        style={{ height: `${revH}px` }}
                        className="w-2.5 sm:w-3 rounded-t-md bg-sky-500 group-hover:bg-sky-600 transition-all"
                      />
                      <div
                        style={{ height: `${inH}px` }}
                        className="w-2.5 sm:w-3 rounded-t-md bg-emerald-500 group-hover:bg-emerald-600 transition-all"
                      />
                      <div
                        style={{ height: `${outH}px` }}
                        className="w-2.5 sm:w-3 rounded-t-md bg-rose-400 group-hover:bg-rose-500 transition-all"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium mt-2">
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payment Status Donut & Top Packages */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between gap-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'id' ? 'Status Pembayaran' : 'Payment Breakdown'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {totalPbCount} {lang === 'id' ? 'booking aktif' : 'active bookings'}
            </p>

            <div className="flex items-center gap-5">
              {/* SVG Donut */}
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                  <circle cx="18" cy="18" r="15.915" fill="none" stroke="#f1f5f9" strokeWidth="4" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.915"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="4"
                    strokeDasharray={`${lunasPct} ${100 - lunasPct}`}
                    strokeDashoffset="0"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.915"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="4"
                    strokeDasharray={`${dpPct} ${100 - dpPct}`}
                    strokeDashoffset={`-${lunasPct}`}
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.915"
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="4"
                    strokeDasharray={`${unpaidPct} ${100 - unpaidPct}`}
                    strokeDashoffset={`-${lunasPct + dpPct}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-sm font-black text-slate-900">{lunasPct}%</span>
                  <span className="text-[9px] font-bold text-slate-400">LUNAS</span>
                </div>
              </div>

              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    LUNAS ({pb.LUNAS?.count || 0})
                  </span>
                  <span className="font-bold text-slate-900">{lunasPct}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    DP ({pb.DP?.count || 0})
                  </span>
                  <span className="font-bold text-slate-900">{dpPct}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700 font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    BELUM ({pb.BELUM_BAYAR?.count || 0})
                  </span>
                  <span className="font-bold text-slate-900">{unpaidPct}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Top Packages */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <PackageIcon className="w-3.5 h-3.5 text-sky-600" />
              {lang === 'id' ? 'Paket Terlaris' : 'Top Packages'}
            </h4>
            {topPackages.length === 0 ? (
              <p className="text-xs text-slate-400">-</p>
            ) : (
              <div className="space-y-2.5">
                {topPackages.slice(0, 3).map((p) => {
                  const pct = Math.max(8, Math.round((p.revenue / maxPkgRev) * 100));
                  return (
                    <div key={p.package_id} className="text-xs">
                      <div className="flex justify-between font-semibold text-slate-800 mb-1">
                        <span className="truncate pr-2">{p.package_name}</span>
                        <span className="text-slate-500 shrink-0">{p.pax} pax</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Operational Alerts ("Perlu Tindakan") */}
      {(stats?.operationalAlerts?.unpaidCount > 0 ||
        stats?.operationalAlerts?.noGuideCount > 0) && (
        <div className="bg-white rounded-3xl p-6 border border-amber-200/80 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'id' ? 'Perlu Tindakan Operasional' : 'Operational Action Needed'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'id'
                    ? 'Tagihan belum lunas & pengingat penugasan guide'
                    : 'Pending payments & guide assignment reminders'}
                </p>
              </div>
            </div>
            {stats?.operationalAlerts?.noGuideCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigateToTab('bookings')}
                className="text-xs font-bold bg-rose-50 text-rose-700 px-3 py-1.5 rounded-xl border border-rose-200 flex items-center gap-1.5"
              >
                <Users2 className="w-3.5 h-3.5" />
                {stats.operationalAlerts.noGuideCount}{' '}
                {lang === 'id' ? 'Booking belum ada Guide' : 'Bookings missing Guide'}
              </button>
            )}
          </div>

          {stats?.operationalAlerts?.unpaidList?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.operationalAlerts.unpaidList.map((item) => {
                const waUrl = buildWhatsAppFollowUpUrl(item, lang, { currency, rate });
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{item.booking_code}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            item.payment_status === 'DP'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {item.payment_status}
                        </span>
                      </div>
                      <p className="text-slate-700 font-semibold truncate mt-0.5">{item.customer_name}</p>
                      <p className="text-[11px] text-rose-600 font-bold mt-0.5">
                        {lang === 'id' ? 'Sisa:' : 'Due:'} {formatPrice(item.remaining_balance, lang)}
                      </p>
                    </div>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1.5 rounded-xl transition"
                        title="Follow-up WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WA</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Section: Recent Bookings & Upcoming Schedules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Bookings Table (Col Span 2) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">{t('recentBookingsTitle')}</h3>
                <p className="text-xs text-slate-500">{t('recentBookingsSubtitle')}</p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder={
                    lang === 'id'
                      ? 'Cari kode, customer, paket...'
                      : 'Search code, customer, package...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                    <th className="pb-3 px-3">{t('thCodeDate')}</th>
                    <th className="pb-3 px-3">{t('thCustomerPackage')}</th>
                    <th className="pb-3 px-3 text-right">{t('thTotalCost')}</th>
                    <th className="pb-3 px-3 text-center">{t('thPaymentStatus')}</th>
                    <th className="pb-3 px-3 text-center">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecentBookings.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-slate-400">
                        {t('noBookingsFound')}
                      </td>
                    </tr>
                  ) : (
                    filteredRecentBookings.map((b) => {
                      const waUrl =
                        b.payment_status !== 'LUNAS'
                          ? buildWhatsAppFollowUpUrl(
                              {
                                customer_name: b.customer?.customer_name,
                                whatsapp_number: b.customer?.whatsapp_number,
                                booking_code: b.booking_code,
                                package_name: b.package?.package_name,
                                payment_status: b.payment_status,
                                remaining_balance: b.remaining_balance || b.total_cost
                              },
                              lang,
                              { currency, rate }
                            )
                          : null;
                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-bold text-slate-800 block">{b.booking_code}</span>
                            <span className="text-[10px] text-slate-400">
                              {formatDate(b.booking_date, lang)}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-slate-800 block">
                              {b.customer?.customer_name}
                            </span>
                            <span className="text-slate-500 line-clamp-1">
                              {b.package?.package_name} ({b.participant_count} pax)
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <span className="font-bold text-slate-900 block">
                              {formatPrice(b.total_cost, lang)}
                            </span>
                            {parseFloat(b.additional_cost) > 0 && (
                              <span className="text-[10px] text-amber-600 block">
                                {t('additionalFieldCostBadge')} {formatPrice(b.additional_cost, lang)}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                b.payment_status === 'LUNAS'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : b.payment_status === 'DP'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {b.payment_status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onViewInvoice && onViewInvoice(b)}
                                className="bg-slate-100 hover:bg-sky-50 text-sky-700 hover:text-sky-800 font-bold px-2.5 py-1 rounded-lg border border-slate-200 transition"
                              >
                                {t('invoiceBtn')}
                              </button>
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 p-1.5 rounded-lg border border-emerald-200 transition"
                                  title="Follow-up WhatsApp"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">
              {t('showingRecent')} ({filteredRecentBookings.length})
            </span>
            <button
              onClick={() => onNavigateToTab('bookings')}
              className="text-sky-600 font-bold hover:underline"
            >
              {t('viewAllBookings')} &rarr;
            </button>
          </div>
        </div>

        {/* Upcoming Ready Schedules Widget (Col Span 1) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">{t('upcomingSchedulesTitle')}</h3>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                READY
              </span>
            </div>

            <div className="space-y-3">
              {(stats?.upcomingSchedules || []).slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 line-clamp-1">{s.package?.package_name}</p>
                      <div className="flex items-center gap-2 text-slate-500 text-[11px] mt-0.5">
                        <Calendar className="w-3 h-3 text-sky-600 shrink-0" />
                        <span>{formatDate(s.schedule_date, lang)}</span>
                        <span>•</span>
                        <span>{s.start_time?.slice(0, 5)} WIB</span>
                      </div>
                    </div>
                    <span className="font-bold px-2 py-0.5 rounded-md border text-[10px] shrink-0 text-emerald-700 bg-emerald-50 border-emerald-200">
                      {s.status || 'READY'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigateToTab('schedules')}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2.5 rounded-xl transition"
            >
              {t('openScheduleManager')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
