import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import awardPhoto from '../../assets/daloka-award.jpg';

export default function WhyChooseUsSection() {
  const { t } = useLanguage();

  const stats = [
    { value: '2019', label: t('aboutStat1') },
    { value: '10,000+', label: t('aboutStat2') },
  ];

  // Symmetric 6-card grid (without icons)
  const services = [
    { title: t('service1Title'), desc: t('service1Desc') },
    { title: t('service2Title'), desc: t('service2Desc') },
    { title: t('service3Title'), desc: t('service3Desc') },
    { title: t('service4Title'), desc: t('service4Desc') },
    { title: t('service5Title'), desc: t('service5Desc') },
    { title: t('service6Title'), desc: t('service6Desc') },
  ];

  return (
    <section
      id="keunggulan"
      className="scroll-mt-24 py-16 sm:py-20 bg-white dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Top Row: About Daloka Story + Natural 3:4 Award Photo (Unstretched) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest block">
                {t('aboutBadge')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1.5">
                {t('aboutTitle')}
              </h2>
            </div>

            <div className="space-y-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>{t('aboutP1')}</p>
              <p>{t('aboutP2')}</p>
            </div>

            <div className="grid grid-cols-2 gap-6 py-5 border-y border-slate-200 dark:border-slate-800">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{s.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">{s.label}</p>
                </div>
              ))}
            </div>

            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
              {t('aboutTagline')}
            </p>
          </div>

          {/* Award Photo kept at natural 3:4 portrait aspect ratio (no stretching) */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[340px] sm:max-w-[360px] rounded-3xl overflow-hidden shadow-xl border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              <img
                src={awardPhoto}
                alt="Daloka Travel — Best Room Night Production Travel Agent of the Month"
                loading="lazy"
                className="w-full aspect-[3/4] object-contain bg-slate-950"
              />
            </div>
          </div>
        </div>

        {/* Bottom Row: Symmetric 3x2 Service Pillars (without icons) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((s) => (
            <div
              key={s.title}
              className="bg-slate-50/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:border-sky-300 dark:hover:border-sky-600 transition"
            >
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{s.title}</h3>
              <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
