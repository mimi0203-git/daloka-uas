import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  MessageCircle,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  X
} from 'lucide-react';
import { apiFetch, hasUserPermission, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function GuidesModule({ user }) {
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { t } = useLanguage();

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    guide_name: '',
    phone: '',
    status: 'AVAILABLE'
  });

  const canAdd = hasUserPermission(user, 'guides', 'add');
  const canEdit = hasUserPermission(user, 'guides', 'edit');
  const canDelete = hasUserPermission(user, 'guides', 'delete');

  const fetchGuides = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch('/guides');
      if (res.success) setGuides(res.data);
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load tour guides.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuides();
  }, []);

  useAutoRefresh(() => fetchGuides({ silent: true }), { intervalMs: 30000 });

  const openCreateModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      guide_name: '',
      phone: '',
      status: 'AVAILABLE'
    });
    setModalOpen(true);
    setErrorMsg('');
  };

  const openEditModal = (guide) => {
    setIsEditing(true);
    setCurrentId(guide.id);
    setFormData({
      guide_name: guide.guide_name,
      phone: guide.phone,
      status: guide.status
    });
    setModalOpen(true);
    setErrorMsg('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.guide_name || !formData.phone) {
      setErrorMsg('Guide name and phone are required.');
      emitToast('error', 'Guide name and phone are required.');
      return;
    }

    try {
      if (isEditing) {
        await apiFetch(`/guides/${currentId}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        });
        setSuccessMsg('Tour guide updated successfully.');
        emitToast('success', 'Tour guide updated successfully.');
      } else {
        await apiFetch('/guides', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        setSuccessMsg('New tour guide created successfully.');
        emitToast('success', 'New tour guide created successfully.');
      }
      setModalOpen(false);
      fetchGuides();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`${t('confirmDeleteGuide')} "${name}"?`)) return;
    try {
      await apiFetch(`/guides/${id}`, { method: 'DELETE' });
      const msg = `Tour guide "${name}" deleted.`;
      setSuccessMsg(msg);
      emitToast('success', msg);
      fetchGuides();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const filteredGuides = guides.filter((g) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return g.guide_name.toLowerCase().includes(term) || g.phone.includes(term);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {t('guidesModuleTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('guidesModuleSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 min-w-[180px] sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder={t('searchGuidePlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {canAdd && (
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-sky-600/20 transition flex items-center gap-2 shrink-0 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{t('addGuideBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-4 rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-2xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-4 px-5">{t('thGuideName')}</th>
                <th className="py-4 px-5">{t('thContactWA')}</th>
                <th className="py-4 px-5 text-center">{t('thAvailabilityStatus')}</th>
                <th className="py-4 px-5 text-center">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredGuides.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-slate-400">
                    No tour guides found.
                  </td>
                </tr>
              ) : (
                filteredGuides.map((guide) => {
                  const isAvailable = guide.status === 'AVAILABLE';
                  const cleanPhone = guide.phone.replace(/[^0-9]/g, '');

                  return (
                    <tr key={guide.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-700 font-bold flex items-center justify-center shrink-0 border border-sky-200">
                            {guide.guide_name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block text-sm">
                              {guide.guide_name}
                            </span>
                            <span className="text-[11px] text-slate-400">ID Guide #{guide.id}</span>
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
                          <span>{guide.phone}</span>
                        </a>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-bold px-3 py-1 rounded-full text-[11px] ${isAvailable
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                        >
                          {isAvailable ? t('statusAvailable') : t('statusNotAvailable')}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(guide)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 border border-slate-200"
                              title={t('edit')}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(guide.id, guide.guide_name)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200"
                              title={t('delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {isEditing ? t('modalEditGuide') : t('modalAddGuide')}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldGuideFullName')}</label>
                <input
                  type="text"
                  placeholder="e.g. Bagus Pratama"
                  value={formData.guide_name}
                  onChange={(e) => setFormData({ ...formData, guide_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldGuidePhone')}</label>
                <input
                  type="text"
                  placeholder="e.g. 081234567890"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldGuideStatus')}</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="NOT_AVAILABLE">NOT_AVAILABLE</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-md shadow-sky-600/20 transition"
                >
                  {t('saveGuideBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
