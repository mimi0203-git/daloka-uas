import React, { useState, useEffect } from 'react';
import {
  Search,
  MessageCircle,
  History,
  X,
  AlertCircle
} from 'lucide-react';
import { apiFetch, formatDate, formatRupiah, getEffectiveSchedule } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function CustomersModule({ user, onViewInvoice }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const { t, lang } = useLanguage();
  const { formatPrice, currency } = useCurrency();

  const fetchCustomers = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch('/customers');
      if (res.success) setCustomers(res.data);
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load customers.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  useAutoRefresh(() => fetchCustomers({ silent: true }), { intervalMs: 30000 });

  const filteredCustomers = customers.filter((c) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return c.customer_name.toLowerCase().includes(term) || c.whatsapp_number.includes(term);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {t('customersModuleTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('customersModuleSubtitle')}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder={t('searchCustomerPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-4 rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Customers Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-4 px-5">{t('thCustomerName')}</th>
                <th className="py-4 px-5">{t('thContactWA')}</th>
                <th className="py-4 px-5 text-center">{t('thTotalBookingsHistory')}</th>
                <th className="py-4 px-5 text-center">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-slate-400">
                    No matching customers found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const bookingCount = cust.bookings?.length || 0;
                  const cleanPhone = cust.whatsapp_number.replace(/[^0-9]/g, '');

                  return (
                    <tr key={cust.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 font-bold flex items-center justify-center shrink-0 border border-indigo-100">
                            {cust.customer_name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block text-sm">
                              {cust.customer_name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {t('registeredOn')} {formatDate(cust.created_at, lang)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <a
                          href={`https://wa.me/${cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-slate-700 hover:text-emerald-600 font-semibold transition"
                        >
                          <MessageCircle className="w-4 h-4 text-emerald-500" />
                          <span>+{cust.whatsapp_number}</span>
                        </a>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <span className="bg-sky-50 text-sky-800 font-bold px-3 py-1 rounded-full border border-sky-200">
                          {bookingCount} {t('bookingTransactionsCount')}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(cust)}
                          className="bg-slate-100 hover:bg-sky-50 text-sky-700 hover:text-sky-800 font-bold px-3 py-1.5 rounded-xl border border-slate-200 transition inline-flex items-center gap-1.5"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>{t('viewHistoryBtn')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* History Drawer Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {t('drawerBookingHistoryTitle')} {selectedCustomer.customer_name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  WhatsApp: +{selectedCustomer.whatsapp_number}
                </p>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-3 flex-1 text-xs">
              {(selectedCustomer.bookings || []).length === 0 ? (
                <p className="text-center py-8 text-slate-400">
                  {t('noCustomerBookings')}
                </p>
              ) : (
                selectedCustomer.bookings.map((b) => {
                  const effSched = getEffectiveSchedule(b);
                  return (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm">
                          {b.booking_code}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500">{formatDate(b.booking_date, lang)}</span>
                        {effSched.is_rescheduled && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Rescheduled: {formatDate(effSched.schedule_date, lang)}
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-sky-800 mt-1">
                        {b.package?.package_name || 'Tour Package'} ({b.participant_count} Pax)
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                        <span>
                          {t('total')}: <strong className="text-slate-800">{formatPrice(b.total_cost, lang)}</strong>
                          {currency === 'RM' && (
                            <span className="text-slate-400 ml-1">({formatRupiah(b.total_cost, lang)})</span>
                          )}
                        </span>
                        <span>•</span>
                        <span>{t('fieldPaymentMethod')}: {b.payment_method}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                          b.payment_status === 'LUNAS'
                            ? 'bg-emerald-100 text-emerald-800'
                            : b.payment_status === 'DP'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {b.payment_status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCustomer(null);
                          if (onViewInvoice) {
                            onViewInvoice({
                              ...b,
                              customer: b.customer || selectedCustomer
                            });
                          }
                        }}
                        className="bg-white hover:bg-slate-100 text-sky-700 font-bold px-3 py-1 rounded-xl border border-slate-200 transition"
                      >
                        {t('invoiceBtn')}
                      </button>
                    </div>
                  </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 text-right shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
