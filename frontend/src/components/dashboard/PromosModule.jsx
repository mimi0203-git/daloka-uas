import React, { useState, useEffect } from 'react';
import { Tag, Plus, Trash2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { apiFetch, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import CurrencyAmountInput from './CurrencyAmountInput';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function PromosModule() {
  const { lang } = useLanguage();
  const { formatPrice, currency } = useCurrency();
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  const [form, setForm] = useState({
    code: '',
    description: '',
    discount_type: 'PERCENT',
    discount_value: '',
    min_pax: 1,
    max_uses: '',
    valid_until: '',
    is_active: true
  });

  const fetchPromos = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch('/promos');
      if (res.success) setPromos(res.data || []);
    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromos();
  }, []);

  useAutoRefresh(() => fetchPromos({ silent: true }), { intervalMs: 30000 });

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/promos', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          discount_value: parseFloat(form.discount_value) || 0,
          min_pax: Number(form.min_pax) || 1,
          max_uses: form.max_uses ? Number(form.max_uses) : null,
          valid_until: form.valid_until || null
        })
      });
      setForm({
        code: '',
        description: '',
        discount_type: 'PERCENT',
        discount_value: '',
        min_pax: 1,
        max_uses: '',
        valid_until: '',
        is_active: true
      });
      setFormOpen(false);
      emitToast('success', lang === 'id' ? 'Kode promo berhasil dibuat.' : 'Promo code created.');
      fetchPromos();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActive = async (promo) => {
    try {
      await apiFetch(`/promos/${promo.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !promo.is_active })
      });
      emitToast('success', lang === 'id' ? 'Status promo diperbarui.' : 'Promo status updated.');
      fetchPromos();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(lang === 'id' ? 'Hapus kode promo ini?' : 'Delete this promo code?')) return;
    try {
      await apiFetch(`/promos/${id}`, { method: 'DELETE' });
      emitToast('success', lang === 'id' ? 'Kode promo dihapus.' : 'Promo code deleted.');
      fetchPromos();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-sky-600" />
            {lang === 'id' ? 'Manajemen Kode Promo & Diskon' : 'Promo Codes & Discounts'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'id'
              ? 'Buat kode diskon persentase atau nominal tetap untuk rombongan dan campaign.'
              : 'Create percentage or fixed-amount promo codes for groups and campaigns.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((p) => !p)}
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          {lang === 'id' ? 'Buat Promo Baru' : 'New Promo'}
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-3xl p-6 border border-sky-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs"
        >
          <div>
            <label className="block font-bold text-slate-700 mb-1">Kode Promo *</label>
            <input
              type="text"
              required
              placeholder="DALOKA10"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 uppercase font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Tipe Diskon</label>
            <select
              value={form.discount_type}
              onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            >
              <option value="PERCENT">Persentase (%)</option>
              <option value="FIXED">Nominal Tetap (Fixed)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nilai Diskon *</label>
            {form.discount_type === 'FIXED' ? (
              <CurrencyAmountInput
                key="promo-fixed-amount"
                value={form.discount_value}
                onChangeIdr={(nextVal) => setForm({ ...form, discount_value: nextVal })}
                defaultInputCurrency={currency}
                minIdr={1}
                placeholderIdr="e.g. 50000"
                placeholderRm="e.g. 15"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                lang={lang}
                required
              />
            ) : (
              <input
                type="number"
                required
                min="1"
                max="100"
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
              />
            )}
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Minimal Peserta (Pax)</label>
            <input
              type="number"
              min="1"
              value={form.min_pax}
              onChange={(e) => setForm({ ...form, min_pax: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Maksimal Pemakaian (Opsional)</label>
            <input
              type="number"
              min="1"
              placeholder="Tanpa batas"
              value={form.max_uses}
              onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Berlaku Sampai (Opsional)</label>
            <input
              type="date"
              value={form.valid_until}
              onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-bold text-slate-700 mb-1">Keterangan</label>
            <input
              type="text"
              placeholder="Diskon grup keluarga minimal 4 pax"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold"
            >
              Simpan Promo
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
              <th className="pb-3 px-3">Kode</th>
              <th className="pb-3 px-3">Diskon</th>
              <th className="pb-3 px-3">Syarat</th>
              <th className="pb-3 px-3 text-center">Pemakaian</th>
              <th className="pb-3 px-3 text-center">Status</th>
              <th className="pb-3 px-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-400">
                  Loading...
                </td>
              </tr>
            ) : promos.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-400">
                  {lang === 'id' ? 'Belum ada kode promo.' : 'No promo codes yet.'}
                </td>
              </tr>
            ) : (
              promos.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <span className="font-black text-slate-900 bg-sky-50 text-sky-700 px-2.5 py-1 rounded-lg border border-sky-200">
                      {p.code}
                    </span>
                    {p.description && <p className="text-slate-500 mt-1">{p.description}</p>}
                  </td>
                  <td className="py-3 px-3 font-bold text-emerald-700">
                    {p.discount_type === 'PERCENT'
                      ? `${parseFloat(p.discount_value)}%`
                      : formatPrice(p.discount_value, lang)}
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    Min {p.min_pax} pax
                    {p.valid_until && <span className="block text-[11px] text-slate-400">s/d {p.valid_until}</span>}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold">
                    {p.used_count} / {p.max_uses || '∞'}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => toggleActive(p)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        p.is_active
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {p.is_active ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                      {p.is_active ? 'AKTIF' : 'NONAKTIF'}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

