import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import batambridge from '../../assets/batambridge.jpg';
import photoBarelang from '../../assets/barelang.png';
import photoBeachClub from '../../assets/bluefire1.png';

export default function HeroSection() {
  const { t, lang } = useLanguage();

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const trustHighlights = [
    { title: t('statGuaranteed'), sub: t('statGuaranteedSub') },
    { title: t('statLicensed'), sub: t('statLicensedSub') },
    { title: t('statTravelers'), sub: t('statTravelersSub') },
    { title: t('statRealtime'), sub: t('statRealtimeSub') }
  ];

  return (
    <section id="beranda" className="relative pt-10 pb-14 md:pt-16 md:pb-20 overflow-hidden bg-slate-950">
      {/* Background with Batam landscape photo */}
      <div className="absolute inset-0 z-0">
        <img
          src={batambridge}
          alt="Explore Batam with Daloka Travel"
          className="w-full h-full object-cover object-center filter brightness-[0.34] contrast-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/85" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/50" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Headline & CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold text-white tracking-tight leading-[1.1] drop-shadow-sm">
              {t('heroTitleLine1')}{' '}
              <span className="text-sky-300 block sm:inline">
                {t('heroTitleLine2')}
              </span>
            </h1>

            <p className="mt-5 text-sm sm:text-base md:text-lg text-slate-200/95 max-w-xl mx-auto lg:mx-0 font-normal leading-relaxed">
              {t('heroSubtitle')}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center lg:justify-start justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollTo('katalog-paket')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-sky-50 text-slate-950 font-bold text-sm py-3.5 px-7 rounded-xl shadow-lg shadow-black/25 transition active:scale-[0.99]"
              >
                <span>{t('seePackagesBtn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('jadwal-ready')}
                className="w-full sm:w-auto inline-flex items-center justify-center bg-white/10 hover:bg-white/15 border border-white/25 backdrop-blur-md text-white font-semibold text-sm py-3.5 px-7 rounded-xl transition"
              >
                {t('checkAvailabilityBtn')}
              </button>
            </div>
          </div>

          {/* Right Editorial Batam Showcase Card */}
          <div className="lg:col-span-5 hidden lg:block">
            <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-4 shadow-2xl">
              <div className="grid grid-cols-2 gap-3">
                <div className="relative rounded-2xl overflow-hidden aspect-[4/5]">
                  <img
                    src={photoBarelang}
                    alt="Barelang Bridge Batam"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Iconic Route</span>
                    <p className="text-xs font-bold mt-0.5">Barelang Bridge</p>
                  </div>
                </div>
                <div className="relative rounded-2xl overflow-hidden aspect-[4/5] mt-5">
                  <img
                    src={photoBeachClub}
                    alt="Infinity Beach Club Batam"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Coastal Escape</span>
                    <p className="text-xs font-bold mt-0.5">Infinity Beach Club</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-slate-200 px-1">
                <span className="font-semibold">
                  {lang === 'id' ? 'Dipandu lokal sejak 2019' : 'Locally guided since 2019'}
                </span>
                <span className="text-emerald-300 font-bold">Batam · Bintan</span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Trust Strip */}
        <div className="mt-12 pt-7 border-t border-white/15 grid grid-cols-2 md:grid-cols-4 gap-5 text-white">
          {trustHighlights.map((item) => (
            <div key={item.title} className="min-w-0">
              <p className="text-sm font-bold text-white leading-tight">{item.title}</p>
              <p className="text-xs text-slate-300 mt-1 leading-snug">{item.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
