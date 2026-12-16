import React, { useState, useEffect, useCallback } from 'react';
import { Star, Quote, X, Maximize2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../services/api';
import useAutoRefresh from '../../hooks/useAutoRefresh';

import photoBridge from '../../assets/barelang.png';
import photoCake from '../../assets/bluefire1.png';
import photoCoffee from '../../assets/bluefire2.png';
import photoBlueSand from '../../assets/coin.png';
import photoPuncak from '../../assets/eat.png';
import photoGokart from '../../assets/gocart.png';

const PHOTOS = [
  { id: 'barelang', src: photoBridge, caption: 'Barelang Bridge · Private Tour', spanClass: 'col-span-2 md:col-span-2' },
  { id: 'club-group', src: photoCake, caption: 'Infinity Beach Club · Group Fun', spanClass: 'col-span-1' },
  { id: 'club-family', src: photoCoffee, caption: 'Infinity Beach Club · Family Trip', spanClass: 'col-span-1' },
  { id: 'vihara', src: photoBlueSand, caption: 'Vihara Viriya Pala', spanClass: 'col-span-1' },
  { id: 'seafood', src: photoPuncak, caption: 'Ikan Bakar Cianjur Seafood', spanClass: 'col-span-1' },
  { id: 'gokart', src: photoGokart, caption: 'Batam Go-Kart Experience', spanClass: 'col-span-2 md:col-span-2' },
];

const TESTIMONIALS = [];

export default function TestimonialsSection() {
  const { t } = useLanguage();
  const [dynamicTestimonials, setDynamicTestimonials] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const fetchTestimonials = useCallback(() => {
    apiFetch('/public/cms')
      .then((res) => {
        if (res.success && Array.isArray(res.data?.testimonials)) {
          setDynamicTestimonials(res.data.testimonials);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchTestimonials();
  }, [fetchTestimonials]);

  useAutoRefresh(fetchTestimonials, { intervalMs: 30000 });

  const allTestimonials = [...dynamicTestimonials, ...TESTIMONIALS];

  return (
    <section id="testimoni" className="scroll-mt-24 py-16 sm:py-20 bg-slate-50 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest block">
              {t('storiesBadge')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1.5">
              {t('testimonialsTitle')}
            </h2>
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md leading-relaxed">
            {t('testimonialsSubtitle')}
          </p>
        </div>

        {/* Seamless 4x2 Bento Gallery */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {PHOTOS.map((p) => (
            <figure
              key={p.id}
              onClick={() => setSelectedPhoto(p)}
              className={`${p.spanClass} group relative h-44 sm:h-56 md:h-60 rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800 cursor-pointer`}
            >
              <img
                src={p.src}
                alt={p.caption}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent opacity-85 group-hover:opacity-100 transition" />
              <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition backdrop-blur-sm">
                <Maximize2 className="w-3.5 h-3.5" />
              </div>
              <figcaption className="absolute left-3.5 right-3.5 bottom-3 text-white text-xs font-semibold truncate drop-shadow">
                {p.caption}
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Guest Reviews (rendered when CMS has active testimonials) */}
        {allTestimonials.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            {allTestimonials.map((item, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-950 rounded-3xl p-6 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between relative shadow-xs"
              >
                <Quote className="w-8 h-8 text-sky-200 dark:text-sky-900/70 absolute top-5 right-5" />
                <div>
                  <div className="flex items-center gap-1 mb-3" aria-label="5 out of 5 stars">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed relative z-10">
                    “{item.comment}”
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-bold flex items-center justify-center shrink-0 text-xs">
                    {item.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white text-sm">{item.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.origin}</p>
                    <span className="inline-block text-[11px] font-semibold text-sky-600 dark:text-sky-400 mt-0.5">{item.trip}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Photo Preview */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-3xl overflow-hidden bg-slate-900 border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selectedPhoto.src}
              alt={selectedPhoto.caption}
              className="w-full max-h-[80vh] object-contain bg-slate-950"
            />
            <div className="px-5 py-3 bg-slate-900 text-white text-xs sm:text-sm font-semibold">
              {selectedPhoto.caption}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
