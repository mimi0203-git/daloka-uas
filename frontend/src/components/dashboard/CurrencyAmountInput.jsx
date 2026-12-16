import React, { useState } from 'react';
import { useCurrency } from '../../context/CurrencyContext';
import { convertIdrToMyr, convertMyrToIdr, formatCurrency, formatRupiah } from '../../services/api';

function formatRmDraftFromIdr(idrValue, rate) {
  const num = parseFloat(idrValue);
  if (!Number.isFinite(num) || num <= 0) return '';
  const rm = convertIdrToMyr(num, rate);
  return String(Number(rm.toFixed(2)));
}

/**
 * Reusable numeric monetary input that stores exact IDR values in parent state
 * while allowing staff to type in either IDR or RM with live cross-currency conversion.
 */
export default function CurrencyAmountInput({
  value,
  onChangeIdr,
  defaultInputCurrency = 'IDR',
  minIdr = 0,
  placeholderIdr = '0',
  placeholderRm = '0',
  required = false,
  className = 'w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500',
  lang = 'en',
  showHint = true
}) {
  const { rate } = useCurrency();
  const [inputCurrency, setInputCurrency] = useState(
    defaultInputCurrency === 'RM' ? 'RM' : 'IDR'
  );
  const [rmDraftState, setRmDraftState] = useState(() => ({
    text: defaultInputCurrency === 'RM' ? formatRmDraftFromIdr(value, rate) : '',
    idrAnchor: value
  }));

  const displayedRmValue =
    String(value ?? '') === String(rmDraftState.idrAnchor ?? '')
      ? rmDraftState.text
      : formatRmDraftFromIdr(value, rate);

  const handleModeSwitch = (nextMode) => {
    if (nextMode === inputCurrency) return;
    if (nextMode === 'RM') {
      setRmDraftState({
        text: formatRmDraftFromIdr(value, rate),
        idrAnchor: value
      });
    }
    setInputCurrency(nextMode);
  };

  const handleValueChange = (e) => {
    const raw = e.target.value;
    if (inputCurrency === 'IDR') {
      onChangeIdr(raw);
      return;
    }

    if (raw === '' || raw === null) {
      setRmDraftState({ text: '', idrAnchor: '' });
      onChangeIdr('');
      return;
    }

    const idrConverted = convertMyrToIdr(raw, rate);
    setRmDraftState({ text: raw, idrAnchor: idrConverted });
    onChangeIdr(idrConverted);
  };

  const numericIdr = parseFloat(value) || 0;

  return (
    <div>
      <div className="relative flex items-center gap-2">
        <input
          type="number"
          min={inputCurrency === 'IDR' ? minIdr : 0}
          step={inputCurrency === 'RM' ? '0.01' : '1'}
          placeholder={inputCurrency === 'RM' ? placeholderRm : placeholderIdr}
          value={inputCurrency === 'RM' ? displayedRmValue : (value ?? '')}
          onChange={handleValueChange}
          className={className}
          required={required}
        />
        <div
          role="group"
          aria-label="Input currency unit"
          className="inline-flex shrink-0 items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 text-[10px] font-bold"
        >
          {['IDR', 'RM'].map((unit) => {
            const active = inputCurrency === unit;
            return (
              <button
                key={unit}
                type="button"
                onClick={() => handleModeSwitch(unit)}
                className={`px-2 py-1.5 rounded-lg transition ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-sky-700 dark:text-sky-300 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {unit}
              </button>
            );
          })}
        </div>
      </div>

      {showHint && numericIdr > 0 && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          {inputCurrency === 'IDR' ? (
            <>
              ≈ <strong className="text-emerald-700 dark:text-emerald-400">{formatCurrency(numericIdr, { currency: 'RM', rate, lang })}</strong>
            </>
          ) : (
            <>
              {lang === 'id' ? 'Nilai dasar tersimpan:' : 'Stored base value:'}{' '}
              <strong className="text-slate-700 dark:text-slate-200">{formatRupiah(numericIdr, lang)}</strong>
            </>
          )}
        </p>
      )}
    </div>
  );
}
