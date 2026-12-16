import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  X,
  CalendarDays,
  List
} from 'lucide-react';
import { apiFetch, formatDate, hasUserPermission, emitToast, toLocalDateString } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function SchedulesModule({ user }) {
  const [schedules, setSchedules] = useState([]);
  const [packages, setPackages] = useState([]);
  const [rescheduledBookings, setRescheduledBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tabView, setTabView] = useState('all'); // 'all' or 'ready_only'
  const [displayMode, setDisplayMode] = useState('table'); // 'table' or 'calendar'
  const [calendarMonth, setCalendarMonth] = useState(() => toLocalDateString().slice(0, 7));
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { t, lang } = useLanguage();
  const { formatPrice } = useCurrency();

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    package_id: '',
    schedule_date: '',
    start_time: '06:00:00',
    end_time: '17:00:00',
    status: 'READY'
  });

  const canAdd = hasUserPermission(user, 'schedules', 'add');
  const canEdit = hasUserPermission(user, 'schedules', 'edit');
  const canDelete = hasUserPermission(user, 'schedules', 'delete');

  const fetchData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const canPkg = hasUserPermission(user, 'packages', 'view');
      const canBook = hasUserPermission(user, 'bookings', 'view');
      const [schedRes, pkgRes, bookRes] = await Promise.allSettled([
        apiFetch('/schedules'),
        canPkg ? apiFetch('/packages') : apiFetch('/public/packages'),
        canBook ? apiFetch('/bookings') : Promise.resolve({ success: true, data: [] })
      ]);
      if (schedRes.status === 'fulfilled' && schedRes.value.success) {
        setSchedules(schedRes.value.data);
      } else if (schedRes.status === 'rejected' && !silent) {
        setErrorMsg(schedRes.reason?.message || 'Failed to load schedules.');
      }
      if (pkgRes.status === 'fulfilled' && pkgRes.value.success) {
        setPackages(pkgRes.value.data);
      }
      if (bookRes.status === 'fulfilled' && bookRes.value.success) {
        setRescheduledBookings(
          (bookRes.value.data || []).filter((b) => Boolean(b.custom_schedule_date))
        );
      }
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load schedules.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useAutoRefresh(() => fetchData({ silent: true }), { intervalMs: 30000 });

  const openCreateModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    setFormData({
      package_id: packages[0]?.id || '',
      schedule_date: toLocalDateString(tomorrow),
      start_time: '06:00',
      end_time: '17:00',
      status: 'READY'
    });
    setModalOpen(true);
    setErrorMsg('');
  };

  const openEditModal = (sched) => {
    setIsEditing(true);
    setCurrentId(sched.id);
    setFormData({
      package_id: sched.package_id,
      schedule_date: sched.schedule_date,
      start_time: sched.start_time?.slice(0, 5),
      end_time: sched.end_time?.slice(0, 5),
      status: sched.status
    });
    setModalOpen(true);
    setErrorMsg('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.package_id || !formData.schedule_date) {
      const msg = 'Please select package and departure date.';
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }

    try {
      const payload = {
        ...formData,
        start_time: formData.start_time.length === 5 ? `${formData.start_time}:00` : formData.start_time,
        end_time: formData.end_time.length === 5 ? `${formData.end_time}:00` : formData.end_time
      };

      if (isEditing) {
        await apiFetch(`/schedules/${currentId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        setSuccessMsg('Schedule updated successfully.');
        emitToast('success', 'Schedule updated successfully.');
      } else {
        await apiFetch('/schedules', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setSuccessMsg('New schedule created successfully.');
        emitToast('success', 'New schedule created successfully.');
      }
      setModalOpen(false);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDelete = async (id, dateStr) => {
    if (!window.confirm(`${t('confirmDeleteSchedule')} ${dateStr}?`)) return;
    try {
      await apiFetch(`/schedules/${id}`, { method: 'DELETE' });
      setSuccessMsg('Schedule deleted.');
      emitToast('success', 'Schedule deleted.');
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const filteredSchedules = schedules.filter((s) => {
    if (tabView === 'ready_only' && s.status !== 'READY') return false;
    if (!search) return true;
    const term = search.toLowerCase();
    const pkgName = s.package?.package_name?.toLowerCase() || '';
    const dateStr = s.schedule_date || '';
    return pkgName.includes(term) || dateStr.includes(term);
  });

  return (
    <div className="space-y-6">
      {/* Header & View Switcher */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {t('schedulesModuleTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('schedulesModuleSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Tab View */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold text-slate-600">
            <button
              type="button"
              onClick={() => setTabView('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                tabView === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              {t('allSchedulesTab')} ({schedules.length})
            </button>
            <button
              type="button"
              onClick={() => setTabView('ready_only')}
              className={`px-3 py-1.5 rounded-lg transition ${
                tabView === 'ready_only'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-700 hover:text-emerald-900'
              }`}
            >
              {t('readyRecapTab')} ({schedules.filter((s) => s.status === 'READY').length})
            </button>
          </div>

          {/* Table / Calendar Switch */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setDisplayMode('table')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 ${
                displayMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
              title="Table View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('calendar')}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 ${
                displayMode === 'calendar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
              title="Calendar View"
            >
              <CalendarDays className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-48">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={t('searchScheduleInput')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {canAdd && (
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md shadow-sky-600/20 transition flex items-center gap-2 shrink-0 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{t('newScheduleBtn')}</span>
            </button>
          )}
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
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Calendar View or Table View */}
      {displayMode === 'calendar' ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-sky-600" />
              {lang === 'id' ? 'Kalender Keberangkatan' : 'Departure Calendar'}
            </h3>
            <input
              type="month"
              value={calendarMonth}
              onChange={(e) => setCalendarMonth(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800"
            />
          </div>

          {(() => {
            const [y, m] = calendarMonth.split('-').map(Number);
            const firstDay = new Date(y, m - 1, 1).getDay();
            const daysInMonth = new Date(y, m, 0).getDate();
            const cells = [];
            for (let i = 0; i < firstDay; i += 1) cells.push(null);
            for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

            return (
              <div className="overflow-x-auto pb-1">
                <div className="grid grid-cols-7 gap-2 text-xs min-w-[640px]">
                {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((dayName) => (
                  <div key={dayName} className="text-center font-bold text-slate-400 py-1">
                    {dayName}
                  </div>
                ))}
                {cells.map((day, idx) => {
                  if (!day) return <div key={`empty-${idx}`} className="min-h-[82px] rounded-xl bg-slate-50/50" />;
                  const dateStr = `${calendarMonth}-${String(day).padStart(2, '0')}`;
                  const dayScheds = filteredSchedules.filter((s) => String(s.schedule_date).slice(0, 10) === dateStr);
                  const dayCustRescheds = rescheduledBookings.filter(
                    (b) => String(b.custom_schedule_date).slice(0, 10) === dateStr
                  );
                  return (
                    <div
                      key={dateStr}
                      className="min-h-[82px] rounded-xl border border-slate-200/80 p-1.5 bg-white flex flex-col gap-1"
                    >
                      <span className="text-[11px] font-bold text-slate-500">{day}</span>
                      {dayScheds.map((s) => (
                        <div
                          key={s.id}
                          className={`text-left px-1.5 py-1 rounded-lg text-[10px] font-bold truncate ${
                            s.status === 'FULL'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}
                          title={s.package?.package_name}
                        >
                          {s.start_time?.slice(0, 5)} {s.package?.package_name}
                        </div>
                      ))}
                      {dayCustRescheds.map((b) => (
                        <div
                          key={`resched-${b.id}`}
                          className="text-left px-1.5 py-1 rounded-lg text-[10px] font-bold truncate bg-indigo-50 text-indigo-800 border border-indigo-200"
                          title={`${b.customer?.customer_name || b.booking_code} — ${b.package?.package_name || ''} (${b.booking_code})`}
                        >
                          {String(b.custom_start_time || b.schedule?.start_time || '').slice(0, 5)} {b.customer?.customer_name || b.booking_code}
                        </div>
                      ))}
                    </div>
                  );
                })}
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-4 px-5">{t('thLinkedPackage')}</th>
                <th className="py-4 px-5">{t('thDepartureDate')}</th>
                <th className="py-4 px-5">{t('thOperatingHours')}</th>
                <th className="py-4 px-5 text-center">{t('thScheduleStatus')}</th>
                <th className="py-4 px-5 text-center">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSchedules.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400">
                    No schedules match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredSchedules.map((sched) => {
                  const isFull = sched.status === 'FULL';

                  return (
                    <tr key={sched.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-900 block text-sm">
                          {sched.package?.package_name || 'Package #' + sched.package_id}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatPrice(sched.package?.price, lang)} / pax
                        </span>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-2 font-bold text-slate-800">
                          <Calendar className="w-3.5 h-3.5 text-sky-600" />
                          <span>{formatDate(sched.schedule_date, lang)}</span>
                        </div>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {sched.start_time?.slice(0, 5)} - {sched.end_time?.slice(0, 5)} WIB
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-bold px-3 py-1 rounded-full text-[11px] ${
                            isFull
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {isFull ? t('statusFull') : t('statusReady')}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(sched)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 border border-slate-200"
                              title={t('edit')}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(sched.id, sched.schedule_date)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200"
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
      )}

      {/* Modal Add / Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {isEditing ? t('modalEditSchedule') : t('modalAddSchedule')}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldSelectPackage')}</label>
                <select
                  value={formData.package_id}
                  onChange={(e) => setFormData({ ...formData, package_id: e.target.value })}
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
                <label className="font-bold text-slate-700 block mb-1">{t('thDepartureDate')}</label>
                <input
                  type="date"
                  value={formData.schedule_date}
                  onChange={(e) => setFormData({ ...formData, schedule_date: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldStartTime')}</label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldEndTime')}</label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldAvailabilityStatus')}</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="READY">READY</option>
                  <option value="FULL">FULL</option>
                </select>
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
                  {t('saveScheduleBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
