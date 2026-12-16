import React, { createContext, useContext, useState } from 'react';
import { getTranslation } from '../services/i18n';
import { ChevronDown } from 'lucide-react';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  // Default to English ('en') as requested
  const [lang, setLangState] = useState(() => {
    return localStorage.getItem('daloka_lang') || 'en';
  });

  const setLang = (newLang) => {
    const validLang = newLang === 'id' ? 'id' : 'en';
    setLangState(validLang);
    localStorage.setItem('daloka_lang', validLang);
  };

  const t = (key) => {
    return getTranslation(lang, key);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

function FlagIcon({ code }) {
  if (code === 'id') {
    return (
      <svg
        viewBox="0 0 30 20"
        className="w-4 h-3 rounded-[2.5px] shrink-0 ring-1 ring-black/15 dark:ring-white/20"
        aria-hidden="true"
      >
        <rect width="30" height="10" fill="#DC2626" />
        <rect y="10" width="30" height="10" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 30 20"
      className="w-4 h-3 rounded-[2.5px] shrink-0 ring-1 ring-black/15 dark:ring-white/20"
      aria-hidden="true"
    >
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" strokeWidth="2.2" />
      <path d="M15 0V20M0 10H30" stroke="#FFFFFF" strokeWidth="6.5" />
      <path d="M15 0V20M0 10H30" stroke="#C8102E" strokeWidth="3.8" />
    </svg>
  );
}

// Reusable Language Switcher Component
export const LanguageSwitcher = ({ className = '', dark = false }) => {
  const { lang, setLang } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const languages = [
    { code: 'en', label: 'English' },
    { code: 'id', label: 'Bahasa Indonesia' },
  ];

  const currentLangObj = languages.find((l) => l.code === lang) || languages[0];

  return (
    <div className={`relative inline-block text-left select-none ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition border ${
          dark
            ? 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-slate-700/80 shadow-sm'
            : 'bg-white/90 hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 shadow-sm'
        }`}
        aria-label="Change Language"
      >
        <FlagIcon code={currentLangObj.code} />
        <span className="uppercase tracking-wider">{currentLangObj.code}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-1.5 w-44 rounded-2xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 text-xs text-slate-700 dark:text-slate-200 animate-fadeIn">
            <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 mb-1">
              Select Language
            </div>
            {languages.map((l) => {
              const isActive = l.code === lang;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLang(l.code);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between transition ${
                    isActive
                      ? 'bg-sky-50 dark:bg-sky-950/60 font-bold text-sky-700 dark:text-sky-300'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <FlagIcon code={l.code} />
                    <span>{l.label}</span>
                  </span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

