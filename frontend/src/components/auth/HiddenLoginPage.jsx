import React, { useState } from 'react';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { apiFetch, setAuthSession } from '../../services/api';
import { useLanguage, LanguageSwitcher } from '../../context/LanguageContext';
import ThemeSwitcher from '../common/ThemeSwitcher';
import logodaloka from '../../assets/logodaloka.png';

const CURRENT_YEAR = new Date().getFullYear();

export default function HiddenLoginPage({ onLoginSuccess, onBackToPublic }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { t, lang } = useLanguage();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg(t('loginErrorRequired'));
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password })
      });

      if (res.success && res.data?.token) {
        setAuthSession(res.data.token, res.data.user);
        if (onLoginSuccess) {
          onLoginSuccess(res.data.user);
        }
      } else {
        setErrorMsg(res.message || 'Access denied.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const highlights = lang === 'id'
    ? [
        'Manajemen paket wisata & jadwal keberangkatan terpadu',
        'Pencatatan booking, invoice resmi & arus kas operasional',
        'Kontrol akses berbasis peran (RBAC) terenkripsi'
      ]
    : [
        'Unified tour package & departure schedule management',
        'Booking tracking, official invoicing & financial ledger',
        'Encrypted role-based staff access control'
      ];

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden transition-colors">
      {/* Subtle architectural background accents */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-sky-200/50 dark:bg-sky-900/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-cyan-200/40 dark:bg-cyan-900/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl w-full relative z-10 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl shadow-slate-900/10 dark:shadow-none border border-slate-200/90 dark:border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="hidden md:flex md:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-white p-8 lg:p-10 flex-col justify-between relative overflow-hidden">
          <div className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-sky-500/15 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <img
                src={logodaloka}
                alt="Daloka Travel"
                className="w-11 h-11 object-contain shrink-0 drop-shadow-md"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-black tracking-tight text-white">
                    {t('appName')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-medium">{t('appSubtitle')}</p>
              </div>
            </div>

            <div className="mt-10">
              <span className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                {lang === 'id' ? 'Portal Internal' : 'Operations Workspace'}
              </span>
              <h2 className="text-2xl font-black tracking-tight text-white mt-2 leading-snug">
                {t('loginPortalTitle')}
              </h2>
              <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                {t('loginPortalSubtitle')}
              </p>
            </div>

            <ul className="mt-8 space-y-3">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 pt-8 border-t border-white/10 flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{t('loginSecurityNotice')}</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-between bg-white dark:bg-slate-900">
          <div>
            {/* Top Utility Bar */}
            <div className="flex items-center justify-between gap-3 mb-8">
              {onBackToPublic ? (
                <button
                  type="button"
                  onClick={onBackToPublic}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-400 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Kembali ke Website' : 'Back to Website'}</span>
                </button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <ThemeSwitcher />
                <LanguageSwitcher />
              </div>
            </div>

            {/* Mobile Logo */}
            <div className="flex items-center gap-3 mb-6 md:hidden">
              <img
                src={logodaloka}
                alt="Daloka Travel"
                className="w-10 h-10 object-contain shrink-0 drop-shadow-sm"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                    {t('appName')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('appSubtitle')}</p>
              </div>
            </div>

            {/* Heading */}
            <div className="mb-7">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {lang === 'id' ? 'Masuk ke Dashboard' : 'Sign in to Dashboard'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {lang === 'id'
                  ? 'Gunakan akun staf resmi Anda untuk melanjutkan.'
                  : 'Enter your authorized staff credentials to continue.'}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-2xl p-3.5 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  {t('loginUsernameLabel')}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder={t('loginUsernamePlaceholder')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-800 transition"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  {t('loginPasswordLabel')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder={t('loginPasswordPlaceholder')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-11 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-800 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 transition"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-sky-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99]"
                >
                  {loading ? (
                    <span>{t('loginVerifyingBtn')}</span>
                  ) : (
                    <>
                      <span>{t('loginSubmitBtn')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>© {CURRENT_YEAR} Daloka Travel</span>
            <span className="md:hidden inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              JWT Secured
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
