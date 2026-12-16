import React, { useState, useEffect } from 'react';
import { MessageSquareQuote, HelpCircle, Plus, Trash2, Star, AlertCircle } from 'lucide-react';
import { apiFetch, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function CmsContentModule() {
  const { lang } = useLanguage();
  const [subTab, setSubTab] = useState('testimonials');
  const [testimonials, setTestimonials] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [error, setError] = useState('');

  const [tForm, setTForm] = useState({ name: '', origin: '', trip: '', rating: 5, comment: '', is_published: true });
  const [fForm, setFForm] = useState({
    question_id: '',
    answer_id: '',
    question_en: '',
    answer_en: '',
    sort_order: 0,
    is_published: true
  });

  const loadAll = async () => {
    try {
      const [tRes, fRes] = await Promise.all([apiFetch('/cms/testimonials'), apiFetch('/cms/faqs')]);
      if (tRes.success) setTestimonials(tRes.data || []);
      if (fRes.success) setFaqs(fRes.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useAutoRefresh(loadAll, { intervalMs: 30000 });

  const addTestimonial = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/cms/testimonials', { method: 'POST', body: JSON.stringify(tForm) });
      setTForm({ name: '', origin: '', trip: '', rating: 5, comment: '', is_published: true });
      emitToast('success', lang === 'id' ? 'Testimoni berhasil ditambahkan.' : 'Testimonial added.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTestimonial = async (id) => {
    if (!window.confirm(lang === 'id' ? 'Hapus testimoni ini?' : 'Delete this testimonial?')) return;
    try {
      await apiFetch(`/cms/testimonials/${id}`, { method: 'DELETE' });
      emitToast('success', lang === 'id' ? 'Testimoni berhasil dihapus.' : 'Testimonial deleted.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const addFaq = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/cms/faqs', { method: 'POST', body: JSON.stringify(fForm) });
      setFForm({ question_id: '', answer_id: '', question_en: '', answer_en: '', sort_order: 0, is_published: true });
      emitToast('success', lang === 'id' ? 'FAQ berhasil ditambahkan.' : 'FAQ added.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteFaq = async (id) => {
    if (!window.confirm(lang === 'id' ? 'Hapus FAQ ini?' : 'Delete this FAQ?')) return;
    try {
      await apiFetch(`/cms/faqs/${id}`, { method: 'DELETE' });
      emitToast('success', lang === 'id' ? 'FAQ berhasil dihapus.' : 'FAQ deleted.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            {lang === 'id' ? 'CMS Testimoni & FAQ Publik' : 'Public Testimonials & FAQ CMS'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'id'
              ? 'Kelola ulasan tamu dan daftar pertanyaan yang tampil di halaman depan.'
              : 'Manage guest reviews and FAQs displayed on the public landing page.'}
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-bold w-fit max-w-full">
          <button
            type="button"
            onClick={() => setSubTab('testimonials')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 ${
              subTab === 'testimonials' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <MessageSquareQuote className="w-4 h-4" />
            Testimoni ({testimonials.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('faqs')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 ${
              subTab === 'faqs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            FAQ ({faqs.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {subTab === 'testimonials' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={addTestimonial}
            className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-3 text-xs h-fit"
          >
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-sky-600" />
              Tambah Testimoni
            </h3>
            <input
              type="text"
              required
              placeholder="Nama Tamu (mis. Mei Lin)"
              value={tForm.name}
              onChange={(e) => setTForm({ ...tForm, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <input
              type="text"
              required
              placeholder="Asal Kota/Negara (mis. Singapore)"
              value={tForm.origin}
              onChange={(e) => setTForm({ ...tForm, origin: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <input
              type="text"
              required
              placeholder="Paket Trip (mis. 3D2N Batam Private)"
              value={tForm.trip}
              onChange={(e) => setTForm({ ...tForm, trip: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <select
              value={tForm.rating}
              onChange={(e) => setTForm({ ...tForm, rating: Number(e.target.value) })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Bintang
                </option>
              ))}
            </select>
            <textarea
              required
              rows="3"
              placeholder="Isi ulasan tamu..."
              value={tForm.comment}
              onChange={(e) => setTForm({ ...tForm, comment: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <button
              type="submit"
              className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 rounded-xl"
            >
              Simpan Testimoni
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {testimonials.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 border border-slate-200/90 text-center text-xs text-slate-400">
                Belum ada testimoni di database.
              </div>
            ) : (
              testimonials.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm flex justify-between gap-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      {[...Array(t.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <p className="text-slate-700 italic">“{t.comment}”</p>
                    <p className="font-bold text-slate-900 mt-2">
                      {t.name} <span className="font-normal text-slate-500">({t.origin}) • {t.trip}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTestimonial(t.id)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 h-fit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={addFaq}
            className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-3 text-xs h-fit"
          >
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-sky-600" />
              Tambah FAQ
            </h3>
            <input
              type="text"
              required
              placeholder="Pertanyaan (ID)"
              value={fForm.question_id}
              onChange={(e) => setFForm({ ...fForm, question_id: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <textarea
              required
              rows="2"
              placeholder="Jawaban (ID)"
              value={fForm.answer_id}
              onChange={(e) => setFForm({ ...fForm, answer_id: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <input
              type="text"
              required
              placeholder="Question (EN)"
              value={fForm.question_en}
              onChange={(e) => setFForm({ ...fForm, question_en: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <textarea
              required
              rows="2"
              placeholder="Answer (EN)"
              value={fForm.answer_en}
              onChange={(e) => setFForm({ ...fForm, answer_en: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
            <button
              type="submit"
              className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 rounded-xl"
            >
              Simpan FAQ
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {faqs.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 border border-slate-200/90 text-center text-xs text-slate-400">
                Belum ada FAQ tambahan di database (menggunakan FAQ bawaan).
              </div>
            ) : (
              faqs.map((f) => (
                <div
                  key={f.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm flex justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900">{f.question_id}</p>
                    <p className="text-slate-600">{f.answer_id}</p>
                    <p className="text-[11px] text-sky-700 pt-1">EN: {f.question_en}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteFaq(f.id)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 h-fit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

