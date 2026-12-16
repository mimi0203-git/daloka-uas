import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  Users2,
  CalendarClock,
  Wallet
} from 'lucide-react';
import { apiFetch, formatDate, formatRupiah, hasUserPermission, emitToast, toLocalDateString, getEffectiveSchedule } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import CurrencyAmountInput from './CurrencyAmountInput';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function BookingsModule({ user, onViewInvoice }) {
  const [bookings, setBookings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t, lang } = useLanguage();
  const { formatPrice, currency } = useCurrency();

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [fieldCostModalOpen, setFieldCostModalOpen] = useState(false);
  const [selectedBookingForCost, setSelectedBookingForCost] = useState(null);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [selectedBookingForReschedule, setSelectedBookingForReschedule] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({
    new_date: '',
    start_time: '06:00',
    end_time: '17:00',
    reschedule_note: ''
  });
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [selectedBookingForSettle, setSelectedBookingForSettle] = useState(null);
  const [settleMethod, setSettleMethod] = useState('Cash (via Guide di Batam)');

  // Installment / Cicilan Modal
  const [installmentModal, setInstallmentModal] = useState({
    open: false,
    booking: null,
    payments: [],
    loading: false
  });
  const [installmentForm, setInstallmentForm] = useState({
    amount: '',
    payment_method: 'Transfer Bank',
    payment_date: toLocalDateString(),
    note: ''
  });

  // New Booking Form
  const [newBookingData, setNewBookingData] = useState({
    customer_id: '',
    customer_name: '',
    whatsapp_number: '',
    package_id: '',
    schedule_id: '',
    guide_id: '',
    participant_count: 1,
    dp_amount: 0,
    payment_method: 'Transfer Bank',
    booking_status: 'CONFIRMED',
    additional_cost: 0,
    additional_cost_note: ''
  });

  // Biaya Tambahan Lapangan Form
  const [fieldCostData, setFieldCostData] = useState({
    additional_cost: 0,
    additional_cost_note: ''
  });

  const canAdd = hasUserPermission(user, 'bookings', 'add');
  const canEdit = hasUserPermission(user, 'bookings', 'edit');
  const canDelete = hasUserPermission(user, 'bookings', 'delete');

  const openInstallmentModal = async (b) => {
    setInstallmentModal({ open: true, booking: b, payments: [], loading: true });
    setInstallmentForm({
      amount: parseFloat(b.remaining_balance) > 0 ? String(b.remaining_balance) : '',
      payment_method: 'Transfer Bank',
      payment_date: toLocalDateString(),
      note: ''
    });
    try {
      const res = await apiFetch(`/bookings/${b.id}/payments`);
      if (res.success) {
        setInstallmentModal({ open: true, booking: b, payments: res.data || [], loading: false });
      }
    } catch (err) {
      setErrorMsg(err.message);
      setInstallmentModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleAddInstallment = async (e) => {
    e.preventDefault();
    if (!installmentModal.booking) return;
    try {
      const res = await apiFetch(`/bookings/${installmentModal.booking.id}/payments`, {
        method: 'POST',
        body: JSON.stringify(installmentForm)
      });
      if (res.success) {
        const msg = lang === 'id' ? 'Pembayaran cicilan berhasil dicatat.' : 'Installment payment recorded.';
        setSuccessMsg(msg);
        emitToast('success', msg);
        await openInstallmentModal(res.data.booking);
        fetchData();
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const fetchData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      if (paymentFilter) params.append('paymentStatus', paymentFilter);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const canPkg = hasUserPermission(user, 'packages', 'view');
      const canSched = hasUserPermission(user, 'schedules', 'view');
      const canGuide = hasUserPermission(user, 'guides', 'view');

      const [bookRes, pkgRes, schedRes, guideRes] = await Promise.allSettled([
        apiFetch(`/bookings?${params.toString()}`),
        canPkg ? apiFetch('/packages') : apiFetch('/public/packages'),
        canSched ? apiFetch('/schedules?status=READY') : apiFetch('/public/ready-schedules'),
        canGuide ? apiFetch('/guides') : Promise.resolve({ success: true, data: [] })
      ]);

      if (bookRes.status === 'fulfilled' && bookRes.value.success) {
        setBookings(bookRes.value.data);
      } else if (bookRes.status === 'rejected' && !silent) {
        setErrorMsg(bookRes.reason?.message || 'Failed to load bookings.');
      }
      if (pkgRes.status === 'fulfilled' && pkgRes.value.success) setPackages(pkgRes.value.data);
      if (schedRes.status === 'fulfilled' && schedRes.value.success) setSchedules(schedRes.value.data);
      if (guideRes.status === 'fulfilled' && guideRes.value.success) setGuides(guideRes.value.data);
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load bookings.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [search, statusFilter, paymentFilter, startDate, endDate]);

  useAutoRefresh(() => fetchData({ silent: true }), { intervalMs: 30000 });

  // Computed totals for Create Booking modal (wajib DP minimal 50%)
  const selectedCreatePkg = packages.find((p) => String(p.id) === String(newBookingData.package_id));
  const createTotalCost =
    ((parseFloat(selectedCreatePkg?.price) || 0) * (parseInt(newBookingData.participant_count, 10) || 1)) +
    (parseFloat(newBookingData.additional_cost) || 0);
  const minDp50 = Math.ceil(createTotalCost * 0.5);

  // Open Create Booking Modal
  const openCreateModal = () => {
    const defaultPkg = packages[0];
    const availableSched = schedules.find((s) => String(s.package_id) === String(defaultPkg?.id));
    const defaultTotal = parseFloat(defaultPkg?.price) || 0;

    setNewBookingData({
      customer_id: '',
      customer_name: '',
      whatsapp_number: '',
      package_id: defaultPkg?.id || '',
      schedule_id: availableSched?.id || '',
      guide_id: guides[0]?.id || '',
      participant_count: 1,
      dp_amount: Math.ceil(defaultTotal * 0.5),
      payment_method: 'Transfer Bank',
      booking_status: 'CONFIRMED',
      additional_cost: 0,
      additional_cost_note: ''
    });
    setCreateModalOpen(true);
    setErrorMsg('');
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!newBookingData.customer_name || !newBookingData.whatsapp_number) {
      const msg = 'Customer name and WhatsApp are required.';
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }
    if (!newBookingData.package_id || !newBookingData.schedule_id) {
      const msg = 'Please select package and ready schedule.';
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }
    const dpNum = parseFloat(newBookingData.dp_amount) || 0;
    if (dpNum < minDp50) {
      const msg =
        currency === 'RM'
          ? `Minimal DP wajib 50% dari total biaya (${formatPrice(minDp50, lang)} / ${formatRupiah(minDp50, lang)}).`
          : `Minimal DP wajib 50% dari total biaya (${formatPrice(minDp50, lang)}).`;
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }

    try {
      const payload = {
        ...newBookingData,
        participant_count: Math.max(1, parseInt(newBookingData.participant_count, 10) || 1)
      };
      const res = await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (res.success) {
        const msg = `Booking ${res.data.booking_code} created successfully.`;
        setSuccessMsg(msg);
        emitToast('success', msg);
        setCreateModalOpen(false);
        fetchData();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Open Field Cost Modal
  const openFieldCostModal = (booking) => {
    setSelectedBookingForCost(booking);
    setFieldCostData({
      additional_cost: booking.additional_cost || 0,
      additional_cost_note: booking.additional_cost_note || ''
    });
    setFieldCostModalOpen(true);
    setErrorMsg('');
  };

  const handleSaveFieldCost = async (e) => {
    e.preventDefault();
    if (!selectedBookingForCost) return;

    try {
      await apiFetch(`/bookings/${selectedBookingForCost.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          additional_cost: parseFloat(fieldCostData.additional_cost) || 0,
          additional_cost_note: fieldCostData.additional_cost_note
        })
      });
      const msg = 'Additional field cost updated & accumulated to invoice.';
      setSuccessMsg(msg);
      emitToast('success', msg);
      setFieldCostModalOpen(false);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Quick Status Updates
  const handleQuickStatusUpdate = async (bookingId, patchData) => {
    try {
      await apiFetch(`/bookings/${bookingId}`, {
        method: 'PUT',
        body: JSON.stringify(patchData)
      });
      const msg = 'Booking status updated.';
      setSuccessMsg(msg);
      emitToast('success', msg);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Reschedule Modal Handlers (per-customer schedule override, master schedule untouched)
  const openRescheduleModal = (booking) => {
    const eff = getEffectiveSchedule(booking);
    setSelectedBookingForReschedule(booking);
    setRescheduleForm({
      new_date: eff.schedule_date ? String(eff.schedule_date).slice(0, 10) : toLocalDateString(),
      start_time: eff.start_time ? String(eff.start_time).slice(0, 5) : '06:00',
      end_time: eff.end_time ? String(eff.end_time).slice(0, 5) : '17:00',
      reschedule_note: eff.reschedule_note || ''
    });
    setRescheduleModalOpen(true);
    setErrorMsg('');
  };

  const handleSaveReschedule = async (e) => {
    e.preventDefault();
    if (!selectedBookingForReschedule || !rescheduleForm.new_date) {
      const msg = lang === 'id' ? 'Tanggal keberangkatan baru wajib diisi.' : 'New departure date is required.';
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }
    try {
      await apiFetch(`/bookings/${selectedBookingForReschedule.id}/reschedule`, {
        method: 'POST',
        body: JSON.stringify(rescheduleForm)
      });
      const custName = selectedBookingForReschedule.customer?.customer_name || selectedBookingForReschedule.booking_code;
      const msg =
        lang === 'id'
          ? `Jadwal khusus customer ${custName} berhasil diubah (${selectedBookingForReschedule.booking_code}).`
          : `Schedule for customer ${custName} updated (${selectedBookingForReschedule.booking_code}).`;
      setSuccessMsg(msg);
      emitToast('success', msg);
      setRescheduleModalOpen(false);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Settle Payment Modal Handlers
  const openSettleModal = (booking) => {
    setSelectedBookingForSettle(booking);
    setSettleMethod('Cash (via Guide di Batam)');
    setSettleModalOpen(true);
    setErrorMsg('');
  };

  const handleConfirmSettle = async (e) => {
    e.preventDefault();
    if (!selectedBookingForSettle) return;
    await handleQuickStatusUpdate(selectedBookingForSettle.id, {
      payment_status: 'LUNAS',
      payment_method: settleMethod
    });
    setSettleModalOpen(false);
  };

  const handleDeleteBooking = async (id, code) => {
    if (!window.confirm(`${t('confirmDeleteBooking')} "${code}"?`)) return;
    try {
      await apiFetch(`/bookings/${id}`, { method: 'DELETE' });
      const msg = `Booking ${code} deleted.`;
      setSuccessMsg(msg);
      emitToast('success', msg);
      fetchData();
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
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              {t('bookingsModuleTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('bookingsModuleSubtitle')}
            </p>
          </div>

          {canAdd && (
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-sky-600/20 transition flex items-center gap-2 shrink-0 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{t('inputNewBookingBtn')}</span>
            </button>
          )}
        </div>

        {/* Global Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={t('searchSchedulePlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">{t('allBookingStatuses')}</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="PENDING">PENDING</option>
            <option value="SELESAI">SELESAI</option>
            <option value="DIBATALKAN">DIBATALKAN</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">{t('allPaymentStatuses')}</option>
            <option value="LUNAS">LUNAS (Paid)</option>
            <option value="DP">DP (Deposit)</option>
            <option value="BELUM_BAYAR">BELUM BAYAR (Unpaid)</option>
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <span className="text-slate-400 font-bold">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('');
              setPaymentFilter('');
              setStartDate('');
              setEndDate('');
            }}
            className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-2 rounded-xl transition"
          >
            {t('reset')}
          </button>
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

      {/* Bookings Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-4 px-5">{t('thCodeDate')}</th>
                <th className="py-4 px-5">{t('thCustomerName')}</th>
                <th className="py-4 px-5">{t('thLinkedPackage')}</th>
                <th className="py-4 px-5">{t('thGuideAssigned')}</th>
                <th className="py-4 px-5 text-right">{t('thCostBreakdown')}</th>
                <th className="py-4 px-5 text-center">{t('status')}</th>
                <th className="py-4 px-5 text-center">{t('thActionsFieldCost')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    {t('noBookingsFound')}
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const remBalance = parseFloat(b.remaining_balance) || 0;
                  const addCost = parseFloat(b.additional_cost) || 0;

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className="font-bold text-slate-900 block text-sm font-mono">
                          {b.booking_code}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDate(b.booking_date, lang)}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-800 block">
                          {b.customer?.customer_name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          +{b.customer?.whatsapp_number}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <span className="font-bold text-sky-800 block line-clamp-1">
                          {b.package?.package_name}
                        </span>
                        {(() => {
                          const eff = getEffectiveSchedule(b);
                          return (
                            <div className="space-y-0.5">
                              <span className="text-[11px] text-slate-500 block">
                                {formatDate(eff.schedule_date, lang)} ({b.participant_count} Pax)
                              </span>
                              {eff.is_rescheduled && (
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                                  title={eff.reschedule_note || ''}
                                >
                                  Rescheduled · {b.customer?.customer_name}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        {b.guide ? (
                          <span className="font-semibold text-slate-800 flex items-center gap-1">
                            <Users2 className="w-3.5 h-3.5 text-sky-600" />
                            {b.guide.guide_name}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">{t('unassignedGuide')}</span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <span className="font-black text-slate-900 block text-sm">
                          {formatPrice(b.total_cost, lang)}
                        </span>
                        {addCost > 0 && (
                          <span className="text-[10px] text-amber-700 block font-semibold">
                            {t('additionalFieldCostBadge')} {formatPrice(addCost, lang)}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400 block">
                          DP: {formatPrice(b.dp_amount, lang)} | {t('remainingBalanceLabel')} {formatPrice(remBalance, lang)}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <div className="space-y-1">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                              b.payment_status === 'LUNAS'
                                ? 'bg-emerald-100 text-emerald-800'
                                : b.payment_status === 'DP'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {b.payment_status}
                          </span>
                          <span
                            className={`block text-[10px] font-bold ${
                              b.booking_status === 'SELESAI'
                                ? 'text-indigo-600'
                                : b.booking_status === 'CONFIRMED'
                                ? 'text-emerald-600'
                                : b.booking_status === 'DIBATALKAN'
                                ? 'text-rose-500'
                                : 'text-slate-500'
                            }`}
                          >
                            {b.booking_status}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Invoice Button */}
                          <button
                            type="button"
                            onClick={() => onViewInvoice && onViewInvoice(b)}
                            className="bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold px-2.5 py-1 rounded-lg border border-sky-200 transition"
                            title={t('invoicePreviewTitle')}
                          >
                            {t('invoiceBtn')}
                          </button>

                          {/* Installment / Cicilan Button */}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openInstallmentModal(b)}
                              className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold px-2 py-1 rounded-lg border border-teal-200 transition flex items-center gap-1"
                              title={lang === 'id' ? 'Riwayat Cicilan & Bayar' : 'Installment History'}
                            >
                              <Wallet className="w-3 h-3" />
                              <span>{lang === 'id' ? 'Cicilan' : 'Pay'}</span>
                            </button>
                          )}

                          {/* Field Cost Button */}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openFieldCostModal(b)}
                              className="bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-lg border border-amber-200 transition"
                              title={t('fieldCostBtn')}
                            >
                              {t('fieldCostBtn')}
                            </button>
                          )}

                          {/* Reschedule Button (No-Cancel policy: reschedule only) */}
                          {canEdit && b.booking_status !== 'SELESAI' && b.booking_status !== 'DIBATALKAN' && (
                            <button
                              type="button"
                              onClick={() => openRescheduleModal(b)}
                              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-2.5 py-1 rounded-lg border border-indigo-200 transition flex items-center gap-1"
                              title={t('rescheduleBtn')}
                            >
                              <CalendarClock className="w-3 h-3" />
                              <span>{t('rescheduleBtn')}</span>
                            </button>
                          )}

                          {/* Quick Mark LUNAS if not lunas */}
                          {canEdit && b.payment_status !== 'LUNAS' && (
                            <button
                              type="button"
                              onClick={() => openSettleModal(b)}
                              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2 py-1 rounded-lg border border-emerald-200 text-[10px]"
                              title={t('markPaidBtn')}
                            >
                              {t('markPaidBtn')}
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBooking(b.id, b.booking_code)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title={t('delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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

      {/* Modal Input Booking Baru */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t('modalNewBookingTitle')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('modalNewBookingSubtitle')}
                </p>
              </div>
              <button onClick={() => setCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-2xl text-sky-900 text-[11px] leading-relaxed">
                {t('minDpNotice')}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldCustomerName')}</label>
                  <input
                    type="text"
                    placeholder="e.g. Rian Anggara"
                    value={newBookingData.customer_name}
                    onChange={(e) => setNewBookingData({ ...newBookingData, customer_name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldWhatsAppNumber')}</label>
                  <input
                    type="text"
                    placeholder="e.g. 6281234567890"
                    value={newBookingData.whatsapp_number}
                    onChange={(e) => setNewBookingData({ ...newBookingData, whatsapp_number: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldSelectPackage')}</label>
                <select
                  value={newBookingData.package_id}
                  onChange={(e) => {
                    const pkgId = e.target.value;
                    const chosenPkg = packages.find((p) => String(p.id) === String(pkgId));
                    const schedForPkg = schedules.find((s) => String(s.package_id) === String(pkgId));
                    const newTotal = (parseFloat(chosenPkg?.price) || 0) * (parseInt(newBookingData.participant_count, 10) || 1);
                    setNewBookingData({
                      ...newBookingData,
                      package_id: pkgId,
                      schedule_id: schedForPkg ? schedForPkg.id : '',
                      dp_amount: Math.ceil(newTotal * 0.5)
                    });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                >
                  <option value="">-- {t('fieldSelectPackage')} --</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.package_name} ({formatPrice(p.price, lang)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('modalSelectSchedule')}</label>
                <select
                  value={newBookingData.schedule_id}
                  onChange={(e) => setNewBookingData({ ...newBookingData, schedule_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                >
                  <option value="">-- {t('modalSelectSchedule')} --</option>
                  {schedules
                    .filter((s) => !newBookingData.package_id || String(s.package_id) === String(newBookingData.package_id))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {formatDate(s.schedule_date, lang)} ({s.start_time?.slice(0, 5)} WIB) - {s.status}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldParticipantCount')}</label>
                  <input
                    type="number"
                    min="1"
                    value={newBookingData.participant_count}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        setNewBookingData({
                          ...newBookingData,
                          participant_count: ''
                        });
                        return;
                      }
                      const parsed = parseInt(raw, 10);
                      const count = Number.isFinite(parsed) && parsed > 0 ? parsed : '';
                      const newTotal = (parseFloat(selectedCreatePkg?.price) || 0) * (count || 1);
                      setNewBookingData({
                        ...newBookingData,
                        participant_count: count,
                        dp_amount: count ? Math.ceil(newTotal * 0.5) : newBookingData.dp_amount
                      });
                    }}
                    onBlur={() => {
                      if (!newBookingData.participant_count || parseInt(newBookingData.participant_count, 10) < 1) {
                        const fallbackTotal = parseFloat(selectedCreatePkg?.price) || 0;
                        setNewBookingData((prev) => ({
                          ...prev,
                          participant_count: 1,
                          dp_amount: Math.ceil(fallbackTotal * 0.5)
                        }));
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldAssignGuide')}</label>
                  <select
                    value={newBookingData.guide_id}
                    onChange={(e) => setNewBookingData({ ...newBookingData, guide_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">-- {t('unassignedGuide')} --</option>
                    {guides.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.guide_name} ({g.status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                    <label className="font-bold text-slate-700">
                      {t('fieldDPAmount')} <span className="text-rose-600">(Min 50%)</span>
                    </label>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setNewBookingData({ ...newBookingData, dp_amount: minDp50 })}
                        className="text-[10px] font-bold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded hover:bg-sky-200"
                      >
                        {t('setDp50Btn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewBookingData({ ...newBookingData, dp_amount: createTotalCost })}
                        className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded hover:bg-emerald-200"
                      >
                        {t('setFullPayBtn')}
                      </button>
                    </div>
                  </div>
                  <CurrencyAmountInput
                    key={createModalOpen ? 'booking-dp-open' : 'booking-dp-closed'}
                    value={newBookingData.dp_amount}
                    onChangeIdr={(nextVal) => setNewBookingData({ ...newBookingData, dp_amount: nextVal })}
                    defaultInputCurrency={currency}
                    minIdr={minDp50}
                    placeholderIdr={String(minDp50)}
                    lang={lang}
                    required
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Total: <strong>{formatPrice(createTotalCost, lang)}</strong> · Min DP: <strong className="text-sky-700">{formatPrice(minDp50, lang)}</strong>
                  </p>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldPaymentMethod')}</label>
                  <select
                    value={newBookingData.payment_method}
                    onChange={(e) => setNewBookingData({ ...newBookingData, payment_method: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                    <option value="Cash (via Guide di Batam)">Cash (via Guide di Batam)</option>
                    <option value="Cash">Cash (Tunai)</option>
                    <option value="Kartu Debit">Kartu Debit</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-md shadow-sky-600/20 transition"
                >
                  {t('saveBookingBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Biaya Tambahan Lapangan */}
      {fieldCostModalOpen && selectedBookingForCost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t('modalFieldCostTitle')}
                </h3>
                <p className="text-xs text-amber-700 font-medium mt-0.5">
                  Booking: {selectedBookingForCost.booking_code}
                </p>
              </div>
              <button onClick={() => setFieldCostModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFieldCost} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900">
                {t('fieldCostNotice')}
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {t('fieldCostAmountLabel')}
                </label>
                <CurrencyAmountInput
                  key={`fieldcost-${selectedBookingForCost.id}`}
                  value={fieldCostData.additional_cost}
                  onChangeIdr={(nextVal) => setFieldCostData({ ...fieldCostData, additional_cost: nextVal })}
                  defaultInputCurrency={parseFloat(selectedBookingForCost.additional_cost) > 0 ? 'IDR' : currency}
                  placeholderIdr="e.g. 150000"
                  placeholderRm="e.g. 35"
                  lang={lang}
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {t('fieldCostNoteLabel')}
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g. Additional warm jacket rental, local drone permits..."
                  value={fieldCostData.additional_cost_note}
                  onChange={(e) => setFieldCostData({ ...fieldCostData, additional_cost_note: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFieldCostModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold shadow-md shadow-amber-600/20 transition"
                >
                  {t('saveFieldCostBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Reschedule Jadwal Khusus Customer */}
      {rescheduleModalOpen && selectedBookingForReschedule && (() => {
        const currentEff = getEffectiveSchedule(selectedBookingForReschedule);
        const custName = selectedBookingForReschedule.customer?.customer_name || '-';
        const altSchedules = schedules.filter(
          (s) =>
            String(s.package_id) === String(selectedBookingForReschedule.package_id) &&
            s.status === 'READY'
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {t('modalRescheduleTitle')}
                  </h3>
                  <p className="text-xs text-indigo-700 font-semibold mt-0.5">
                    {custName} • {selectedBookingForReschedule.booking_code} ({selectedBookingForReschedule.participant_count} Pax)
                  </p>
                </div>
                <button onClick={() => setRescheduleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveReschedule} className="space-y-4 mt-4 text-xs">
                <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-200 text-indigo-900 leading-relaxed">
                  {lang === 'id'
                    ? `Perubahan jadwal ini hanya berlaku untuk booking atas nama ${custName}. Master jadwal paket dan customer lain tidak ikut berubah.`
                    : `This schedule change applies only to ${custName}'s booking. Master package schedules and other customers remain unchanged.`}
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">
                    {t('currentScheduleLabel')}
                  </span>
                  <span className="font-bold text-slate-800 block mt-0.5">
                    {selectedBookingForReschedule.package?.package_name} — {formatDate(currentEff.schedule_date, lang)}
                  </span>
                  {currentEff.start_time && (
                    <span className="text-[11px] text-slate-500">
                      {String(currentEff.start_time).slice(0, 5)} - {String(currentEff.end_time || '').slice(0, 5)} WIB
                    </span>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {lang === 'id' ? `Tanggal Baru (${custName})` : `New Date (${custName})`}
                  </label>
                  <input
                    type="date"
                    value={rescheduleForm.new_date}
                    onChange={(e) => setRescheduleForm({ ...rescheduleForm, new_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {lang === 'id' ? 'Jam Mulai' : 'Start Time'}
                    </label>
                    <input
                      type="time"
                      value={rescheduleForm.start_time}
                      onChange={(e) => setRescheduleForm({ ...rescheduleForm, start_time: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      {lang === 'id' ? 'Jam Selesai' : 'End Time'}
                    </label>
                    <input
                      type="time"
                      value={rescheduleForm.end_time}
                      onChange={(e) => setRescheduleForm({ ...rescheduleForm, end_time: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                </div>

                {altSchedules.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                      {lang === 'id' ? 'Atau isi cepat dari jadwal READY:' : 'Or quick-fill from READY schedule:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {altSchedules.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            setRescheduleForm((prev) => ({
                              ...prev,
                              new_date: String(s.schedule_date).slice(0, 10),
                              start_time: s.start_time ? String(s.start_time).slice(0, 5) : prev.start_time,
                              end_time: s.end_time ? String(s.end_time).slice(0, 5) : prev.end_time
                            }))
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-[11px] font-semibold transition"
                        >
                          {formatDate(s.schedule_date, lang)} ({s.start_time?.slice(0, 5)})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {lang === 'id' ? 'Catatan Reschedule (Opsional)' : 'Reschedule Note (Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder={lang === 'id' ? 'mis. Request geser tanggal via WhatsApp' : 'e.g. Requested date change via WhatsApp'}
                    value={rescheduleForm.reschedule_note}
                    onChange={(e) => setRescheduleForm({ ...rescheduleForm, reschedule_note: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setRescheduleModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md shadow-indigo-600/20 transition"
                  >
                    {t('saveRescheduleBtn')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Modal Konfirmasi Pelunasan (Termasuk Pelunasan di Batam via Guide) */}
      {settleModalOpen && selectedBookingForSettle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t('modalSettleTitle')}
                </h3>
                <p className="text-xs text-emerald-700 font-medium mt-0.5">
                  Booking: {selectedBookingForSettle.booking_code}
                </p>
              </div>
              <button onClick={() => setSettleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSettle} className="space-y-4 mt-4 text-xs">
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-900 flex justify-between items-center">
                <span className="font-semibold">{t('remainingBalanceLabel')}</span>
                <div className="text-right">
                  <span className="font-black text-base text-emerald-700 block">
                    {formatPrice(selectedBookingForSettle.remaining_balance, lang)}
                  </span>
                  {currency === 'RM' && (
                    <span className="text-[11px] text-emerald-700/80">
                      {formatRupiah(selectedBookingForSettle.remaining_balance, lang)}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {t('settleMethodLabel')}
                </label>
                <select
                  value={settleMethod}
                  onChange={(e) => setSettleMethod(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Cash (via Guide di Batam)">Cash (via Guide di Batam)</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Cash">Cash (Tunai Kantor)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSettleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/20 transition"
                >
                  {t('confirmSettleBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Installment / Cicilan Modal */}
      {installmentModal.open && installmentModal.booking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setInstallmentModal({ open: false, booking: null, payments: [], loading: false })}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-teal-600" />
                  {lang === 'id' ? 'Riwayat Cicilan & Pembayaran' : 'Installments & Payment History'}
                </h3>
                <p className="text-xs text-slate-500">
                  {installmentModal.booking.booking_code} • Sisa:{' '}
                  <strong className="text-rose-600">
                    {formatPrice(installmentModal.booking.remaining_balance, lang)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallmentModal({ open: false, booking: null, payments: [], loading: false })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Record New Installment */}
            {installmentModal.booking.payment_status !== 'LUNAS' && (
              <form onSubmit={handleAddInstallment} className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
                <p className="font-bold text-slate-800">
                  {lang === 'id' ? 'Catat Pembayaran Baru (Otomatis masuk Kas)' : 'Record New Payment'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CurrencyAmountInput
                    key={`inst-${installmentModal.booking.id}`}
                    value={installmentForm.amount}
                    onChangeIdr={(nextVal) => setInstallmentForm({ ...installmentForm, amount: nextVal })}
                    defaultInputCurrency={currency}
                    minIdr={1}
                    placeholderIdr="Nominal (IDR)"
                    placeholderRm="Amount (RM)"
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2"
                    lang={lang}
                    required
                  />
                  <select
                    value={installmentForm.payment_method}
                    onChange={(e) => setInstallmentForm({ ...installmentForm, payment_method: e.target.value })}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 self-start"
                  >
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={installmentForm.payment_date}
                    onChange={(e) => setInstallmentForm({ ...installmentForm, payment_date: e.target.value })}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="Catatan (mis. DP 2 / Pelunasan)"
                    value={installmentForm.note}
                    onChange={(e) => setInstallmentForm({ ...installmentForm, note: e.target.value })}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 rounded-xl"
                >
                  {lang === 'id' ? 'Simpan Pembayaran' : 'Save Payment'}
                </button>
              </form>
            )}

            {/* Payment History List */}
            <div className="mt-4 space-y-2 text-xs">
              <p className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">
                {lang === 'id' ? 'Riwayat Pembayaran' : 'Payment Records'}
              </p>
              {installmentModal.loading ? (
                <p className="text-slate-400 py-4 text-center">Loading...</p>
              ) : installmentModal.payments.length === 0 ? (
                <p className="text-slate-400 py-4 text-center">
                  {lang === 'id' ? 'Belum ada catatan cicilan.' : 'No installment records yet.'}
                </p>
              ) : (
                installmentModal.payments.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-emerald-700">{formatPrice(p.amount, lang)}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.payment_date} • {p.payment_method}
                        {p.note ? ` • ${p.note}` : ''}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {p.recorder?.name || 'Admin'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
