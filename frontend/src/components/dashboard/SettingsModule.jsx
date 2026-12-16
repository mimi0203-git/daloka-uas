import React, { useState, useEffect } from 'react';
import { Save, CheckCircle2, AlertCircle, Phone, Mail, MapPin, Building } from 'lucide-react';
import { apiFetch, DEFAULT_WHATSAPP_NUMBER, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import InstagramIcon from '../common/InstagramIcon';

export default function SettingsModule({ onSettingsUpdated }) {
  const [formData, setFormData] = useState({
    company_name: '',
    whatsapp_number: '',
    company_address: '',
    company_email: '',
    instagram_url: '',
    invoice_footer: ''
  });
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const { t } = useLanguage();

  const fetchSettings = async () => {
    try {
      const res = await apiFetch('/public/settings');
      if (res.success && res.data) {
        setFormData({
          company_name: res.data.company_name || 'Daloka Travel Agent',
          whatsapp_number: res.data.whatsapp_number || DEFAULT_WHATSAPP_NUMBER,
          company_address: res.data.company_address || '',
          company_email: res.data.company_email || '',
          instagram_url: res.data.instagram_url || '',
          invoice_footer: res.data.invoice_footer || ''
        });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load settings.');
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await apiFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify(formData)
      });
      if (res.success) {
        setSuccessMsg('Settings updated successfully.');
        emitToast('success', 'Settings updated successfully.');
        if (onSettingsUpdated) onSettingsUpdated(res.data);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          {t('settingsModuleTitle')}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {t('settingsModuleSubtitle')}
        </p>

        {successMsg && (
          <div className="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-2xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="mt-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs p-4 rounded-2xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 mt-6 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              {t('fieldBrandName')}
            </label>
            <div className="relative">
              <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
                required
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              {t('fieldAdminWANumber')}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-emerald-500 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder={`e.g. ${DEFAULT_WHATSAPP_NUMBER}`}
                value={formData.whatsapp_number}
                onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono font-bold"
                required
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {t('adminWANote')}
            </p>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">{t('fieldOfficeAddress')}</label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={formData.company_address}
                onChange={(e) => setFormData({ ...formData, company_address: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">{t('fieldOfficialEmail')}</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={formData.company_email}
                  onChange={(e) => setFormData({ ...formData, company_email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">{t('fieldInstagram')}</label>
              <div className="relative">
                <InstagramIcon className="w-4 h-4 text-pink-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="@dalokatravel atau https://instagram.com/..."
                  value={formData.instagram_url}
                  onChange={(e) => setFormData({ ...formData, instagram_url: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{t('fieldInstagramHint')}</p>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              {t('fieldInvoiceFooter')}
            </label>
            <textarea
              rows="3"
              value={formData.invoice_footer}
              onChange={(e) => setFormData({ ...formData, invoice_footer: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-md shadow-sky-600/20 transition flex items-center gap-2 active:scale-95 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? t('saving') : t('saveSettingsBtn')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
