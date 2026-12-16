import React, { useState } from 'react';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import { getWhatsAppUrl, toLocalDateString } from '../../services/api';

export default function ReadySchedulesSection({ packages = [], settings }) {
  const { t } = useLanguage();
  const { formatPrice } = useCurrency();
  const [selectedPackage, setSelectedPackage] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [guests, setGuests] = useState(2);
  const [error, setError] = useState('');
  const [today] = useState(() => toLocalDateString());

  const pkg = packages.find((p) => String(p.id) === String(selectedPackage));
  const minGuests = pkg?.min_guests || 1;

  const steps = [
    { title: t('step1Title'), desc: t('step1Desc') },
    { title: t('step2Title'), desc: t('step2Desc') },
    { title: t('step3Title'), desc: t('step3Desc') },
  ];

  const handlePackageChange = (e) => {
    const next = packages.find((p) => String(p.id) === String(e.target.value));
    const nextMinGuests = next?.min_guests || 1;
    setSelectedPackage(e.target.value);
    if (next && Number(guests) < nextMinGuests) setGuests(nextMinGuests);
  };

  const sendWhatsApp = () => {
    if (!pkg || !selectedDate) {
      setError(t('pleaseSelectPackageAndDate'));
      return;
    }
    if (Number(guests) < minGuests) {
      setError(t('minGuestsError'));
      return;
    }
    setError('');
    const date = new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const text = `Hi Daloka Travel, I would like to check availability.\nPackage: ${pkg.package_name}\nDate: ${date}\nGuests: ${guests}`;
    window.open(getWhatsAppUrl(settings, text), '_blank', 'noopener,noreferrer');
  };

  const inputClass =
    'w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-900 transition';
  const labelClass =
    'text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider block';

  return (
    <section id="jadwal-ready" className="scroll-mt-24 py-16 sm:py-20 bg-slate-50 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Side: Editorial Info & Timeline */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {t('readySchedulesTitle')}
              </h2>
              <p className="mt-2.5 text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
                {t('readySchedulesSubtitle')}
              </p>
            </div>

            <ol className="space-y-5 relative">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-4 items-start">
                  <span className="w-8 h-8 shrink-0 rounded-xl bg-sky-600 text-white font-extrabold text-xs flex items-center justify-center shadow-sm">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white">{s.title}</p>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">{s.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Right Side: Elevated Availability Form Card */}
          <div className="lg:col-span-7">
            <div className="bg-white dark:bg-slate-950 rounded-3xl shadow-xl shadow-slate-200/60 dark:shadow-none border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="sch-package" className={labelClass}>
                      {t('selectPackageLabel')}
                    </label>
                    {pkg && (
                      <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
                        {formatPrice(pkg.price)} {t('perPerson')}
                      </span>
                    )}
                  </div>
                  <select
                    id="sch-package"
                    value={selectedPackage}
                    onChange={handlePackageChange}
                    className={inputClass}
                  >
                    <option value="">{t('selectPackagePlaceholder')}</option>
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.package_name} ({formatPrice(p.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sch-date" className={labelClass}>
                    {t('departureDateLabel')}
                  </label>
                  <input
                    id="sch-date"
                    type="date"
                    min={today}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sch-guests" className={labelClass}>
                    {t('guestsLabel')}
                  </label>
                  <input
                    id="sch-guests"
                    type="number"
                    min={minGuests}
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-4 text-xs sm:text-sm text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={sendWhatsApp}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 px-6 rounded-xl shadow-lg shadow-emerald-600/25 transition active:scale-[0.99]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('scheduleWhatsappBtn')}</span>
              </button>

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 text-center">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>{t('whatsappHint')}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
