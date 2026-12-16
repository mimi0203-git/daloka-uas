import React from 'react';
import { MessageCircle, Sparkles, MapPin, Search } from 'lucide-react';
import { formatDate, generateWhatsAppLink } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import CurrencySwitcher from './CurrencySwitcher';

export default function PackagesCatalogSection({
  packages,
  settings,
  searchKeyword = '',
  setSearchKeyword,
  onOpenDetailModal
}) {
  const { t, lang } = useLanguage();
  const { formatPrice, currency, rate } = useCurrency();

  return (
    <section id="katalog-paket" className="scroll-mt-24 py-16 sm:py-20 bg-white dark:bg-slate-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Left-Right Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 pb-6 border-b border-slate-200/80 dark:border-slate-800">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest block">
              {t('popularCatalogBadge')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1.5">
              {t('popularCatalogTitle')}
            </h2>
            <p className="mt-2.5 text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
              {t('popularCatalogSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {setSearchKeyword && (
              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder={lang === 'id' ? 'Cari paket atau rute...' : 'Search package or route...'}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                />
              </div>
            )}
            <CurrencySwitcher showRate />
          </div>
        </div>

        {/* Packages Grid */}
        {(packages || []).length === 0 ? (
          <div className="py-16 text-center rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              {lang === 'id' ? 'Tidak ada paket wisata yang cocok dengan pencarian Anda.' : 'No tour packages match your search.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {(packages || []).map((pkg) => {
              const readySchedules = (pkg.schedules || []).filter((s) => s.status === 'READY');
              const nearestSchedule = readySchedules[0];
              const operationalHours = nearestSchedule
                ? `${nearestSchedule.start_time?.slice(0, 5)} - ${nearestSchedule.end_time?.slice(0, 5)} WIB`
                : (lang === 'en' ? 'As Scheduled' : 'Sesuai Jadwal');
              const scheduleDateStr = nearestSchedule
                ? formatDate(nearestSchedule.schedule_date, lang)
                : (lang === 'en' ? 'Regular Schedule' : 'Jadwal Reguler');

              const waLink = generateWhatsAppLink(
                settings?.whatsapp_number,
                pkg.package_name,
                scheduleDateStr,
                operationalHours,
                pkg.price,
                lang,
                { currency, rate }
              );

              const visitItems = (pkg.visit_list || '')
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean);

              return (
                <article
                  key={pkg.id}
                  className="group bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-sky-300 dark:hover:border-sky-600 transition-all duration-300 flex flex-col"
                >
                  {/* Package Image */}
                  <div
                    onClick={() => onOpenDetailModal(pkg)}
                    className="relative h-56 w-full overflow-hidden bg-slate-100 dark:bg-slate-800 cursor-pointer"
                  >
                    <img
                      src={pkg.image_url || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'}
                      alt={pkg.package_name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

                    {/* Top Badge */}
                    <div className="absolute top-4 left-4">
                      <span className="bg-sky-600/95 text-white font-bold text-[11px] px-3 py-1 rounded-full shadow-md inline-flex items-center gap-1.5 backdrop-blur-sm">
                        <Sparkles className="w-3 h-3 text-amber-300" /> {t('openTripBadge')}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3
                        onClick={() => onOpenDetailModal(pkg)}
                        className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition cursor-pointer line-clamp-1"
                      >
                        {pkg.package_name}
                      </h3>

                      <p className="mt-2 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {pkg.description}
                      </p>

                      {/* Visit Highlights */}
                      {visitItems.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                            {t('highlightDestinations')}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {visitItems.slice(0, 3).map((item, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 text-[11px] bg-slate-50 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 px-2.5 py-1 rounded-lg border border-slate-200/70 dark:border-slate-700 font-medium"
                              >
                                <MapPin className="w-3 h-3 text-sky-500 shrink-0" />
                                <span className="truncate max-w-[140px]">{item}</span>
                              </span>
                            ))}
                            {visitItems.length > 3 && (
                              <span className="text-[11px] bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 px-2.5 py-1 rounded-lg font-semibold">
                                +{visitItems.length - 3} {t('moreDestinations')}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Card Footer: Price & Actions */}
                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="mb-4">
                        <span className="text-[11px] text-slate-400 block font-medium">{t('pricePerParticipant')}</span>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-2xl font-extrabold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition tracking-tight">
                            {formatPrice(pkg.price)}
                          </span>
                          <span className="text-xs text-slate-400 font-medium">{t('perPerson')}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenDetailModal(pkg)}
                          className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold py-2.5 px-3 rounded-xl transition"
                        >
                          {t('viewItinerary')}
                        </button>

                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 px-3 rounded-xl shadow-sm hover:shadow transition flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{t('bookWABtn')}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
