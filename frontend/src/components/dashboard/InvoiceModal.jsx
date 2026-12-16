import React, { useState } from 'react';
import {
  Printer,
  X,
  Calendar,
  Clock,
  MessageCircle,
  Ticket
} from 'lucide-react';
import logodaloka from '../../assets/logodaloka.png';
import { formatDate, formatRupiah, getWhatsAppNumber, parseInstagramInfo, getEffectiveSchedule } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import CurrencySwitcher from '../public/CurrencySwitcher';

export default function InvoiceModal({ booking, settings, onClose }) {
  const [docMode, setDocMode] = useState('invoice'); // 'invoice' | 'eticket'
  const { t, lang } = useLanguage();
  const { currency, inverseRate, formatPrice } = useCurrency();
  if (!booking) return null;

  const pkg = booking.package || {};
  const schedule = getEffectiveSchedule(booking);
  const customer = booking.customer || {};
  const guide = booking.guide || null;
  const instagram = parseInstagramInfo(settings?.instagram_url);

  const operationalHours = schedule.start_time
    ? `${schedule.start_time.slice(0, 5)} - ${schedule.end_time?.slice(0, 5)} WIB`
    : (lang === 'en' ? 'As Scheduled' : 'Sesuai Jadwal');

  const basePrice = parseFloat(pkg.price) || 0;
  const participantCount = parseInt(booking.participant_count) || 1;
  const subtotalPackage = basePrice * participantCount;
  const additionalCost = parseFloat(booking.additional_cost) || 0;
  const totalCost = parseFloat(booking.total_cost) || (subtotalPackage + additionalCost);
  const dpAmount = parseFloat(booking.dp_amount) || 0;
  const remainingBalance = parseFloat(booking.remaining_balance) || Math.max(0, totalCost - dpAmount);
  const isLunas = booking.payment_status === 'LUNAS' || remainingBalance <= 0;

  const handlePrint = () => {
    window.print();
  };

  const handleSendWA = () => {
    const cleanPhone = (customer.whatsapp_number || '').replace(/[^0-9]/g, '');
    let text = '';
    if (lang === 'en') {
      text = `Hello ${customer.customer_name}, here is your Official Daloka Travel Agent Invoice summary:

*Booking Code:* ${booking.booking_code}
*Tour Package:* ${pkg.package_name}
*Departure Date:* ${formatDate(schedule.schedule_date, lang)}
*Operating Hours:* ${operationalHours}
*Assigned Guide:* ${guide ? guide.guide_name : 'Pending Assignment'}

*Invoice Breakdown:*
- Package (${participantCount} pax x ${formatPrice(basePrice, lang)}): ${formatPrice(subtotalPackage, lang)}
${additionalCost > 0 ? `- Additional Field Cost (${booking.additional_cost_note || 'Optional'}): ${formatPrice(additionalCost, lang)}\n` : ''}
*Total Invoice:* ${formatPrice(totalCost, lang)}
*Down Payment (DP):* ${formatPrice(dpAmount, lang)}
*Remaining Balance:* ${formatPrice(remainingBalance, lang)}
*Payment Status:* ${isLunas ? 'PAID IN FULL (Lunas)' : 'DOWN PAYMENT (DP)'}
*Payment Method:* ${booking.payment_method}

_Note: Remaining balance can be settled upon arrival in Batam with our Tour Guide. Cancellations are not available; only rescheduling is permitted._
Thank you for traveling with Daloka Travel Agent!`;
    } else {
      text = `Halo Kak ${customer.customer_name}, berikut kami lampirkan rangkuman Invoice Resmi Daloka Travel Agent:

*Kode Booking:* ${booking.booking_code}
*Paket Wisata:* ${pkg.package_name}
*Tanggal Keberangkatan:* ${formatDate(schedule.schedule_date, lang)}
*Jam Operasional:* ${operationalHours}
*Tour Guide Bertugas:* ${guide ? guide.guide_name : 'Menunggu Penugasan'}

*Rincian Tagihan:*
- Paket (${participantCount} pax x ${formatPrice(basePrice, lang)}): ${formatPrice(subtotalPackage, lang)}
${additionalCost > 0 ? `- Biaya Tambahan Lapangan (${booking.additional_cost_note || 'Opsional'}): ${formatPrice(additionalCost, lang)}\n` : ''}
*Total Biaya:* ${formatPrice(totalCost, lang)}
*Pembayaran Masuk (DP):* ${formatPrice(dpAmount, lang)}
*Sisa Tagihan:* ${formatPrice(remainingBalance, lang)}
*Status Pembayaran:* ${isLunas ? 'LUNAS (Lunas)' : 'BELUM LUNAS / DP'}
*Metode:* ${booking.payment_method}

_Catatan: Pelunasan dapat dilakukan saat tiba di Batam dengan Tour Guide kami. Tidak berlaku cancel/pembatalan, hanya tersedia reschedule jadwal._
Terima kasih atas kepercayaannya bersama Daloka Travel Agent!`;
    }

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn print:static print:bg-transparent print:p-0">
      <div className="invoice-modal-shell bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700 relative overflow-hidden print:max-h-none print:overflow-visible print:border-none print:shadow-none">
        {/* Modal Action Buttons (Hidden on Print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 sm:px-10 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900 no-print">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setDocMode('invoice')}
                className={`px-3 py-1 rounded-lg ${
                  docMode === 'invoice' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Invoice
              </button>
              <button
                type="button"
                onClick={() => setDocMode('eticket')}
                className={`px-3 py-1 rounded-lg flex items-center gap-1 ${
                  docMode === 'eticket' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500'
                }`}
              >
                <Ticket className="w-3.5 h-3.5" />
                E-Ticket
              </button>
            </div>
            <CurrencySwitcher compact />
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                isLunas ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {booking.payment_status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSendWA}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm active:scale-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('sendViaWABtn')}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-sm active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>{t('printOrPdfBtn')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-2 rounded-xl border border-slate-200 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ================= INVOICE OR E-TICKET BODY ================= */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-6 bg-white dark:bg-slate-950/30 print:bg-white print:overflow-visible print:p-0">
        {docMode === 'eticket' ? (
          <div className="invoice-paper border-2 border-dashed border-sky-300 rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-sky-50/60 to-white space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-200 pb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center">
                  <Ticket className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-sky-600">
                    OFFICIAL TOUR VOUCHER / E-TICKET
                  </span>
                  <h2 className="text-xl font-black text-slate-900">
                    {settings?.company_name || 'DALOKA TRAVEL AGENT'}
                  </h2>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Booking Code</span>
                <span className="text-xl font-black text-sky-700 tracking-wider">{booking.booking_code}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Nama Tamu / Guest</span>
                <p className="text-sm font-black text-slate-900 mt-0.5">{customer.customer_name}</p>
                <p className="text-slate-500 mt-0.5">{customer.phone_number || customer.whatsapp_number}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Paket Wisata / Tour</span>
                <p className="text-sm font-black text-slate-900 mt-0.5">{pkg.package_name}</p>
                <p className="text-slate-500 mt-0.5">{participantCount} Pax</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Jadwal Keberangkatan</span>
                <p className="text-sm font-black text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  {formatDate(schedule.schedule_date, lang)}
                </p>
                <p className="text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {operationalHours}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Tour Guide & Status</span>
                <p className="text-sm font-black text-slate-900 mt-0.5">
                  {guide ? guide.guide_name : lang === 'id' ? 'Menunggu Penugasan' : 'Pending Assignment'}
                </p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                    isLunas ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isLunas ? 'PAID IN FULL / LUNAS' : `DP (${formatPrice(remainingBalance, lang)} due)`}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center pt-2 border-t border-sky-200/70">
              {settings?.invoice_footer ||
                'Tunjukkan E-Ticket ini kepada Tour Guide kami saat tiba di meeting point.'}
            </p>
          </div>
        ) : (
        <div className="invoice-paper relative text-slate-800">
          {/* Watermark Stamp */}
          <div className="absolute right-4 top-28 sm:top-20 pointer-events-none select-none z-10 rotate-[-12deg] opacity-85">
            {isLunas ? (
              <div className="border-4 border-emerald-600 text-emerald-600 font-black text-2xl sm:text-3xl px-4 py-2 rounded-2xl tracking-widest uppercase shadow-sm">
                {t('stampLunas')}
              </div>
            ) : (
              <div className="border-4 border-amber-600 text-amber-600 font-black text-xl sm:text-2xl px-4 py-2 rounded-2xl tracking-widest uppercase shadow-sm">
                {t('stampDP')}
              </div>
            )}
          </div>

          {/* Kop Daloka Travel Agent */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b-2 border-slate-900 gap-4">
            <div className="flex items-center gap-3">
              <img
                src={logodaloka}
                alt="Daloka Travel"
                className="w-12 h-12 object-contain shrink-0 drop-shadow-sm"
              />
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900">
                  {settings?.company_name || 'DALOKA TRAVEL AGENT'}
                </h1>
                <p className="text-xs text-slate-500 font-medium">
                  {t('appSubtitle')}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs text-slate-500 space-y-0.5">
              <p className="font-semibold text-slate-700">{settings?.company_address || 'Denpasar - Bali & Malang Raya'}</p>
              <p>WhatsApp: +{getWhatsAppNumber(settings)}</p>
              <p>Email: {settings?.company_email || 'info@dalokatravel.id'}</p>
              {instagram && <p>Instagram: {instagram.handle}</p>}
            </div>
          </div>

          {/* Invoice Meta & Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
            {/* Left: Customer Info */}
            <div>
              <span className="font-bold text-slate-400 uppercase tracking-wider block mb-1">
                {t('billedToCustomer')}
              </span>
              <p className="font-black text-slate-900 text-sm">
                {customer.customer_name || 'Customer'}
              </p>
              <p className="text-slate-600 mt-0.5">
                WhatsApp: +{customer.whatsapp_number || '-'}
              </p>
              <p className="text-slate-600 mt-0.5">
                {t('guideOnDuty')}: <strong className="text-sky-800">{guide ? guide.guide_name : t('notAssignedYet')}</strong>
              </p>
            </div>

            {/* Right: Booking Meta */}
            <div className="sm:text-right space-y-1">
              <div>
                <span className="font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                  {t('transactionCode')}
                </span>
                <span className="font-black text-sky-700 text-base font-mono">
                  {booking.booking_code}
                </span>
              </div>
              <p className="text-slate-600">
                {t('bookingDateLabel')} <strong>{formatDate(booking.booking_date, lang)}</strong>
              </p>
              <p className="text-slate-600">
                {t('bookingStatusLabel')} <strong className="uppercase">{booking.booking_status}</strong>
              </p>
              <p className="text-slate-600">
                {t('paymentMethodLabel')} <strong>{booking.payment_method}</strong>
              </p>
            </div>
          </div>

          {/* Trip Details Highlight */}
          <div className="py-4 bg-sky-50/60 rounded-2xl p-4 my-4 border border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3">
            <div>
              <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider block">
                {t('openTripPackageLabel')}
              </span>
              <span className="font-bold text-slate-900 text-sm">{pkg.package_name}</span>
            </div>
            <div className="flex items-center gap-4 text-slate-600">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                <span>{formatDate(schedule.schedule_date, lang)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-600" />
                <span>{operationalHours}</span>
              </div>
            </div>
          </div>

          {/* Itemized Table Breakdown */}
          <div className="overflow-x-auto my-4">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">{t('thCostItemDesc')}</th>
                  <th className="py-2.5 px-3 text-center">{t('thQty')}</th>
                  <th className="py-2.5 px-3 text-right">{t('thUnitPrice')}</th>
                  <th className="py-2.5 px-3 text-right">{t('thSubtotal')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {/* Package Base Fee */}
                <tr>
                  <td className="py-3 px-3">
                    <p className="font-bold text-slate-900">{pkg.package_name}</p>
                    <p className="text-[11px] text-slate-500">{t('packageBaseDesc')}</p>
                  </td>
                  <td className="py-3 px-3 text-center font-bold">{participantCount} Pax</td>
                  <td className="py-3 px-3 text-right">{formatPrice(basePrice, lang)}</td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">
                    {formatPrice(subtotalPackage, lang)}
                  </td>
                </tr>

                {/* Additional Field Cost (Biaya Tambahan Lapangan) */}
                {additionalCost > 0 && (
                  <tr className="bg-amber-50/50">
                    <td className="py-3 px-3">
                      <p className="font-bold text-amber-900">{t('additionalFieldCostRow')}</p>
                      <p className="text-[11px] text-amber-700 italic">
                        {t('fieldCostNotePrefix')} {booking.additional_cost_note || '-'}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-center font-bold">1</td>
                    <td className="py-3 px-3 text-right">{formatPrice(additionalCost, lang)}</td>
                    <td className="py-3 px-3 text-right font-bold text-amber-900">
                      {formatPrice(additionalCost, lang)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals Calculation Summary */}
          <div className="border-t-2 border-slate-200 pt-4 flex flex-col sm:flex-row justify-between gap-6">
            <div className="text-xs text-slate-500 max-w-sm">
              <span className="font-bold text-slate-700 block mb-1">{t('termsNotesLabel')}</span>
              <p className="leading-relaxed text-[11px]">
                {settings?.invoice_footer || t('bookingPolicyDefault')}
              </p>
              <p className="leading-relaxed text-[10px] text-sky-700 font-semibold mt-1.5">
                • {t('bookingPolicyDefault')}
              </p>
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{t('subtotalPackageLabel')}</span>
                <span className="font-semibold">{formatPrice(subtotalPackage, lang)}</span>
              </div>
              {additionalCost > 0 && (
                <div className="flex justify-between text-amber-800">
                  <span>{t('additionalFieldCostLabel')}</span>
                  <span className="font-semibold">+{formatPrice(additionalCost, lang)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>{t('totalBillLabel')}</span>
                <span className="text-sky-700">{formatPrice(totalCost, lang)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t('dpPaidLabel')}</span>
                <span className="font-bold text-emerald-600">-{formatPrice(dpAmount, lang)}</span>
              </div>
              <div className="flex justify-between text-sm font-black pt-2 border-t border-slate-200">
                <span>{t('remainingBalanceLabel')}</span>
                <span className={remainingBalance <= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                  {formatPrice(remainingBalance, lang)}
                </span>
              </div>
              {currency === 'RM' && (
                <p className="text-[10px] text-slate-400 text-right pt-1">
                  Base: {formatRupiah(totalCost, lang)} (1 RM ≈ IDR {new Intl.NumberFormat('en-US').format(inverseRate)})
                </p>
              )}
            </div>
          </div>

          {/* Signatures */}
          <div className="mt-10 pt-8 border-t border-slate-200 flex justify-between items-end text-xs text-slate-500">
            <div>
              <p className="font-semibold">{t('travelerSignature')}</p>
              <div className="h-16" />
              <p className="font-bold text-slate-800 border-t border-slate-300 pt-1">
                ( {customer.customer_name || 'Customer'} )
              </p>
            </div>

            <div className="text-right">
              <p className="font-semibold">{t('operatorSignature')}</p>
              <div className="h-16 flex items-center justify-end">
                <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-mono">
                  {t('digitallyVerifiedStamp')}
                </span>
              </div>
              <p className="font-bold text-slate-800 border-t border-slate-300 pt-1">
                ( Daloka Administration )
              </p>
            </div>
          </div>
        </div>
        )}
        </div>
      </div>
    </div>
  );
}
