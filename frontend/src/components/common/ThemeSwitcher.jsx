import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export default function ThemeSwitcher({ className = '', darkSurface = false }) {
  const { isDark, toggleTheme } = useTheme();
  const { lang } = useLanguage();

  const label = isDark
    ? (lang === 'id' ? 'Ganti ke Light Mode' : 'Switch to Light Mode')
    : (lang === 'id' ? 'Ganti ke Dark Mode' : 'Switch to Dark Mode');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      aria-pressed={isDark}
      className={`inline-flex items-center justify-center p-2 rounded-xl border text-xs font-bold transition shadow-sm ${
        darkSurface
          ? 'bg-slate-800/90 hover:bg-slate-700 text-amber-300 border-slate-700/80'
          : 'bg-white/90 hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 dark:border-slate-700'
      } ${className}`}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
