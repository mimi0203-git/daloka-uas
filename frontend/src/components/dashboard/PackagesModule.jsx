import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  Upload,
  Image as ImageIcon
} from 'lucide-react';
import { apiFetch, formatRupiah, hasUserPermission, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import CurrencyAmountInput from './CurrencyAmountInput';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function PackagesModule({ user }) {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const { t, lang } = useLanguage();
  const { formatPrice, currency } = useCurrency();

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formData, setFormData] = useState({
    package_name: '',
    price: '',
    description: '',
    visit_list: '',
    included_amenities: '',
    image_url: '',
    is_published: true
  });

  const canAdd = hasUserPermission(user, 'packages', 'add');
  const canEdit = hasUserPermission(user, 'packages', 'edit');
  const canDelete = hasUserPermission(user, 'packages', 'delete');

  const fetchPackages = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch('/packages');
      if (res.success) {
        setPackages(res.data);
      }
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load tour packages.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  useAutoRefresh(() => fetchPackages({ silent: true }), { intervalMs: 30000 });

  const openCreateModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      package_name: '',
      price: '',
      description: '',
      visit_list: '',
      included_amenities: '',
      image_url: '',
      is_published: true
    });
    setModalOpen(true);
    setErrorMsg('');
  };

  const openEditModal = (pkg) => {
    const defaultAmenities = [
      t('featureAcJeep'),
      t('featureTickets'),
      t('featureGuide'),
      t('featureDocumentation')
    ].join('\n');

    setIsEditing(true);
    setCurrentId(pkg.id);
    setFormData({
      package_name: pkg.package_name,
      price: pkg.price,
      description: pkg.description,
      visit_list: pkg.visit_list,
      included_amenities:
        pkg.included_amenities !== null && pkg.included_amenities !== undefined
          ? pkg.included_amenities
          : defaultAmenities,
      image_url: pkg.image_url || '',
      is_published: pkg.is_published
    });
    setModalOpen(true);
    setErrorMsg('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.package_name || !formData.price || !formData.description || !formData.visit_list) {
      setErrorMsg('All fields are required.');
      emitToast('error', 'All fields are required.');
      return;
    }

    try {
      if (isEditing) {
        await apiFetch(`/packages/${currentId}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        });
        setSuccessMsg('Tour package updated successfully.');
        emitToast('success', 'Tour package updated successfully.');
      } else {
        await apiFetch('/packages', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        setSuccessMsg('New tour package created successfully.');
        emitToast('success', 'New tour package created successfully.');
      }
      setModalOpen(false);
      fetchPackages();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size must be 5MB or less.');
      e.target.value = '';
      return;
    }

    setUploadingImage(true);
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/upload', {
          method: 'POST',
          body: JSON.stringify({ filename: file.name, data: reader.result })
        });
        if (res.success && res.url) {
          setFormData((prev) => ({ ...prev, image_url: res.url }));
        }
      } catch (err) {
        setErrorMsg(err.message || 'Failed to upload image.');
      } finally {
        setUploadingImage(false);
        e.target.value = '';
      }
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read selected image file.');
      setUploadingImage(false);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`${t('confirmDeletePackage')} "${name}"?`)) return;
    try {
      await apiFetch(`/packages/${id}`, { method: 'DELETE' });
      const msg = `Package "${name}" deleted.`;
      setSuccessMsg(msg);
      emitToast('success', msg);
      fetchPackages();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const filteredPackages = packages.filter((p) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      p.package_name.toLowerCase().includes(term) ||
      p.description.toLowerCase().includes(term) ||
      p.visit_list.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {t('packagesModuleTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('packagesModuleSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 min-w-[180px] sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder={t('searchPackagePlaceholder')}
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
              <span>{t('addPackageBtn')}</span>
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

      {/* Packages Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-4 px-5">{t('thPackagePhoto')}</th>
                <th className="py-4 px-5">{t('thPricePerPax')}</th>
                <th className="py-4 px-5">{t('thItineraryList')}</th>
                <th className="py-4 px-5 text-center">{t('thPublicationStatus')}</th>
                <th className="py-4 px-5 text-center">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPackages.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400">
                    No tour packages available.
                  </td>
                </tr>
              ) : (
                filteredPackages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={pkg.image_url || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=300&q=80'}
                          alt={pkg.package_name}
                          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200"
                        />
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{pkg.package_name}</p>
                          <p className="text-slate-400 text-[11px] line-clamp-1 max-w-xs mt-0.5">
                            {pkg.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="font-black text-sky-700 text-sm block">
                        {formatPrice(pkg.price, lang)}
                      </span>
                      {currency === 'RM' && (
                        <span className="text-[11px] text-slate-400">
                          {formatRupiah(pkg.price, lang)}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-5">
                      <div className="max-w-sm line-clamp-2 text-slate-600 text-xs">
                        {pkg.visit_list}
                      </div>
                    </td>

                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      {pkg.is_published ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full border border-emerald-200 text-[11px]">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> {t('publishedBadge')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 font-bold px-2.5 py-1 rounded-full border border-slate-200 text-[11px]">
                          <XCircle className="w-3.5 h-3.5 text-slate-400" /> {t('draftBadge')}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(pkg)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 border border-slate-200"
                            title={t('edit')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(pkg.id, pkg.package_name)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200"
                            title={t('delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {isEditing ? t('modalEditPackage') : t('modalAddPackage')}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldPackageName')}</label>
                <input
                  type="text"
                  placeholder="e.g. Open Trip Bromo Sunrise & Savana"
                  value={formData.package_name}
                  onChange={(e) => setFormData({ ...formData, package_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldPricePerPax')}</label>
                <CurrencyAmountInput
                  key={isEditing ? `pkg-edit-${currentId}` : 'pkg-new'}
                  value={formData.price}
                  onChangeIdr={(nextVal) => setFormData({ ...formData, price: nextVal })}
                  defaultInputCurrency={isEditing ? 'IDR' : currency}
                  placeholderIdr="e.g. 450000"
                  placeholderRm="e.g. 150"
                  lang={lang}
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldPackageDesc')}</label>
                <textarea
                  rows="3"
                  placeholder="Comprehensive description of attractions and features..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {t('fieldVisitList')}
                </label>
                <textarea
                  rows="2"
                  placeholder="e.g. Penanjakan 1, Bromo Crater, Whispering Sands, Savana Teletubbies"
                  value={formData.visit_list}
                  onChange={(e) => setFormData({ ...formData, visit_list: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {t('fieldIncludedAmenities')}
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g. Two-way ferry ticket & tax, Hotel stay, Private AC transport"
                  value={formData.included_amenities}
                  onChange={(e) => setFormData({ ...formData, included_amenities: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">{t('fieldIncludedAmenitiesHint')}</p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldImageUrl')}</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="https://example.com/banner.jpg or /uploads/..."
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <label className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 font-bold cursor-pointer hover:bg-sky-100 transition shrink-0 ${uploadingImage ? 'opacity-60 pointer-events-none' : ''}`}>
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? t('uploadingImageText') : t('uploadImageBtn')}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{t('imageUploadHint')}</p>

                {formData.image_url && (
                  <div className="mt-2.5 flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <img
                      src={formData.image_url}
                      alt="Package preview"
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-slate-600 truncate flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{formData.image_url}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, image_url: '' })}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition shrink-0"
                    >
                      {t('removeImageBtn')}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_published"
                  checked={formData.is_published}
                  onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                  className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500"
                />
                <label htmlFor="is_published" className="font-bold text-slate-700 cursor-pointer">
                  {t('fieldPublishCheckbox')}
                </label>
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
                  {t('savePackageBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
