import React, { useState, useEffect, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../services/api';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);
  const [dynamicFaqs, setDynamicFaqs] = useState([]);
  const { t, lang } = useLanguage();

  const fetchFaqs = useCallback(() => {
    apiFetch('/public/cms')
      .then((res) => {
        if (res.success && Array.isArray(res.data?.faqs)) {
          setDynamicFaqs(res.data.faqs);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchFaqs();
  }, [fetchFaqs]);

  useAutoRefresh(fetchFaqs, { intervalMs: 30000 });

  const faqsEn = [
    {
      q: 'Are the trips private?',
      a: 'Yes. Every trip is for your own party only, with no strangers joined in. You can travel solo, as a couple, with family or as a private group.'
    },
    {
      q: 'How do I book?',
      a: 'Send us a WhatsApp message with your package, date and number of guests. Dalvin or Wenny will confirm availability and the price.'
    },
    {
      q: 'Do I need to pay a deposit?',
      a: 'For the car charter, no deposit is needed and you pay when you arrive in Batam. For the 3D2N tour, we share the payment details on WhatsApp once your booking is confirmed.'
    },
    {
      q: 'How many guests do I need for the 3D2N tour?',
      a: 'At least 2 guests. Groups of 6 to 10 guests also get a free restaurant dinner.'
    },
    {
      q: 'Can we change the itinerary?',
      a: 'Yes. Want more shopping, more cafés or more sightseeing? Tell us and we will adjust the plan.'
    },
    {
      q: 'Do you take children?',
      a: 'Yes. Ages 1–2 pay RM 155 (ferry ticket only), ages 3–9 without bed pay RM 368, and ages 10 and above with bed pay the twin sharing price.'
    },
    {
      q: 'What languages do your guides and drivers speak?',
      a: 'Mandarin and English.'
    }
  ];

  const faqsId = [
    {
      q: 'Apakah perjalanan ini bersifat private?',
      a: 'Ya. Setiap perjalanan khusus untuk rombongan Anda sendiri tanpa digabung peserta lain. Bisa untuk solo, pasangan, keluarga, maupun grup kantor.'
    },
    {
      q: 'Bagaimana cara melakukan pemesanan?',
      a: 'Kirimkan pesan WhatsApp dengan memilih paket, tanggal keberangkatan, dan jumlah peserta. Tim kami (Dalvin atau Wenny) akan langsung mengonfirmasi ketersediaan dan harga.'
    },
    {
      q: 'Apakah harus membayar uang muka (DP)?',
      a: 'Untuk sewa mobil privat, tidak perlu DP dan pembayaran bisa dilakukan saat tiba di Batam. Untuk paket tur 3D2N, detail pembayaran akan kami kirimkan via WhatsApp setelah jadwal terkonfirmasi.'
    },
    {
      q: 'Berapa minimal peserta untuk paket tur 3D2N?',
      a: 'Minimal 2 peserta. Khusus rombongan 6 hingga 10 peserta juga mendapatkan bonus makan malam gratis di restoran.'
    },
    {
      q: 'Apakah rute itinerary bisa diubah sesuai keinginan?',
      a: 'Bisa sekali. Ingin lebih banyak agenda belanja, kafe, atau wisata alam? Beri tahu kami agar rute disesuaikan dengan selera Anda.'
    },
    {
      q: 'Apakah anak-anak bisa ikut bergabung?',
      a: 'Tentu bisa. Usia 1–2 tahun hanya tiket ferry RM 155, usia 3–9 tahun tanpa kasur RM 368, dan usia 10 tahun ke atas dengan kasur mengikuti tarif twin sharing.'
    },
    {
      q: 'Bahasa apa yang dikuasai oleh pemandu dan driver?',
      a: 'Pemandu dan driver kami fasih berbahasa Mandarin, Inggris, serta Indonesia.'
    }
  ];

  const staticFaqs = lang === 'en' ? faqsEn : faqsId;
  const mappedDynamicFaqs = dynamicFaqs.map((f) => ({
    q: lang === 'en' ? f.question_en : f.question_id,
    a: lang === 'en' ? f.answer_en : f.answer_id
  }));
  const faqs = [...mappedDynamicFaqs, ...staticFaqs];

  return (
    <section id="faq" className="scroll-mt-24 py-16 sm:py-20 bg-white dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Sticky Header */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-widest block">
              {t('faqBadge')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1.5">
              {t('faqTitle')}
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
              {t('faqSubtitle')}
            </p>
          </div>

          {/* Right Accordion List */}
          <div className="lg:col-span-8 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border overflow-hidden transition ${
                    isOpen
                      ? 'bg-slate-50/70 dark:bg-slate-900 border-sky-300 dark:border-sky-600/70 shadow-sm'
                      : 'bg-white dark:bg-slate-900/50 border-slate-200/90 dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 font-bold text-slate-900 dark:text-white hover:text-sky-600 dark:hover:text-sky-400 transition"
                  >
                    <span className="text-sm sm:text-base leading-snug">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-sky-600 dark:text-sky-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/70 dark:border-slate-800 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
