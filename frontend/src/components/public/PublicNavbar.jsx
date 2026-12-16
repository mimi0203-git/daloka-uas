import React, { useState } from 'react';
import { PhoneCall, Menu, X } from 'lucide-react';
import { useLanguage, LanguageSwitcher } from '../../context/LanguageContext';
import { getWhatsAppUrl } from '../../services/api';
import ThemeSwitcher from '../common/ThemeSwitcher';
import CurrencySwitcher from './CurrencySwitcher';
import logodaloka from '../../assets/logodaloka.png';

export default function PublicNavbar({ settings, onNavigateToSection }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t, lang } = useLanguage();

  const navLinks = [
    { label: t('navHome'), id: 'beranda' },
    { label: t('navCatalog'), id: 'katalog-paket' },
    { label: t('navReadySchedules'), id: 'jadwal-ready' },
    { label: t('navWhyUs'), id: 'keunggulan' },
    { label: t('navTestimonials'), id: 'testimoni' },
    { label: t('navFaq'), id: 'faq' },
  ];

  const handleScroll = (id) => {
    setMobileMenuOpen(false);
    if (onNavigateToSection) {
      onNavigateToSection(id);
    } else {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const waConsultMsg = lang === 'en'
    ? 'Hello Admin Daloka Travel, I would like to consult about Batam tour packages.'
    : 'Halo Admin Daloka Travel, saya ingin konsultasi paket wisata Batam.';
  const waReserveMsg = lang === 'en'
    ? 'Hello Daloka Travel, I would like to inquire about a Batam trip.'
    : 'Halo Daloka Travel, saya ingin menanyakan reservasi paket wisata Batam.';
  const waConsultUrl = getWhatsAppUrl(settings, waConsultMsg);
  const waReserveUrl = getWhatsAppUrl(settings, waReserveMsg);

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div
          onClick={() => handleScroll('beranda')}
          className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
        >
          <img
            src={logodaloka}
            alt="Daloka Travel Agent"
            className="h-10 w-10 object-contain shrink-0"
          />
          <div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white block leading-none">
              {t('appName')}
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tracking-wide mt-0.5">
              {t('appSubtitle')}
            </p>
          </div>
        </div>

        {/* Desktop Nav Links */}
        <div className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleScroll(link.id)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-100/80 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Desktop Right Controls */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <ThemeSwitcher />
          <LanguageSwitcher />

          <a
            href={waReserveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{t('chatWhatsApp')}</span>
          </a>
        </div>

        {/* Mobile menu and Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeSwitcher />
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 pt-2 pb-5 space-y-1.5 shadow-lg animate-fadeIn">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleScroll(link.id)}
              className="w-full text-left px-3.5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-sky-600 dark:hover:text-sky-400 rounded-xl"
            >
              {link.label}
            </button>
          ))}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <CurrencySwitcher compact />
            <a
              href={waConsultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm"
            >
              <PhoneCall className="w-4 h-4" />
              <span>{t('chatWhatsApp')}</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
