import React from 'react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';

const CURRENCIES = [
  { code: 'RM', label: 'RM' },
  { code: 'IDR', label: 'IDR' }
];

export default function CurrencySwitcher({
  className = '',
  rateClassName = '',
  dark = false,
  compact = false,
  showRate = false
}) {
  const { currency, setCurrency, inverseRate, isFallback } = useCurrency();
  const { t } = useLanguage();

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <div
        role="group"
        aria-label={t('currencyLabel')}
        className={`inline-flex items-center rounded-xl p-0.5 border text-xs font-bold transition ${
          dark
            ? 'bg-slate-900/75 backdrop-blur-md border-white/20 shadow-sm'
            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm'
        }`}
      >
        {CURRENCIES.map((c) => {
          const isActive = currency === c.code;
          const activeClass = dark
            ? 'bg-emerald-500 text-white shadow-sm'
            : 'bg-white dark:bg-slate-950 text-sky-700 dark:text-sky-300 shadow-sm';
          const inactiveClass = dark
            ? 'text-slate-300 hover:text-white'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200';

          return (
            <button
              key={c.code}
              type="button"
              onClick={() => setCurrency(c.code)}
              aria-pressed={isActive}
              title={`Switch currency to ${c.code}`}
              className={`${compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'} rounded-lg font-extrabold tracking-wide transition ${
                isActive ? activeClass : inactiveClass
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {showRate && currency === 'RM' && (
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
            dark
              ? 'bg-white/10 text-slate-200 border-white/15'
              : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
          } ${rateClassName}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isFallback ? 'bg-amber-400' : 'bg-emerald-500'
            }`}
          />
          <span>
            {isFallback ? t('currencyRateFallback') : t('currencyRateLive')}: 1 RM ≈ IDR{' '}
            {new Intl.NumberFormat('en-US').format(inverseRate)}
          </span>
        </span>
      )}
    </div>
  );
}
