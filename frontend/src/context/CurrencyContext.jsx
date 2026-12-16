import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  apiFetch,
  DEFAULT_IDR_TO_MYR,
  isValidExchangeRate,
  convertIdrToMyr,
  convertMyrToIdr,
  formatCurrency
} from '../services/api';
import { useLanguage } from './LanguageContext';

const CURRENCY_STORAGE_KEY = 'daloka_currency';
const RATE_CACHE_KEY = 'daloka_exchange_rate_cache';
const RATE_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const BROWSER_FETCH_TIMEOUT_MS = 4000;

const BROWSER_PROVIDERS = [
  {
    name: 'open.er-api.com',
    url: 'https://open.er-api.com/v6/latest/IDR',
    extract: (json) => json?.rates?.MYR
  },
  {
    name: 'frankfurter.dev',
    url: 'https://api.frankfurter.dev/v1/latest?base=IDR&symbols=MYR',
    extract: (json) => json?.rates?.MYR
  },
  {
    name: 'currency-api',
    url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/idr.json',
    extract: (json) => json?.idr?.myr
  }
];

const CurrencyContext = createContext();

function readCachedRate() {
  try {
    const raw = localStorage.getItem(RATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const rate = Number(parsed?.rate);
    if (!isValidExchangeRate(rate)) return null;
    return {
      rate,
      inverseRate: Math.round(1 / rate),
      source: parsed.source || 'cached',
      isFallback: Boolean(parsed.isFallback),
      updatedAt: parsed.updatedAt || null,
      cachedAt: Number(parsed.cachedAt) || 0
    };
  } catch {
    return null;
  }
}

function saveCachedRate(payload) {
  try {
    localStorage.setItem(
      RATE_CACHE_KEY,
      JSON.stringify({
        ...payload,
        cachedAt: Date.now()
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchDirectFromBrowser() {
  for (const provider of BROWSER_PROVIDERS) {
    try {
      const res = await fetch(provider.url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(BROWSER_FETCH_TIMEOUT_MS)
      });
      if (!res.ok) continue;
      const json = await res.json();
      const rate = Number(provider.extract(json));
      if (isValidExchangeRate(rate)) {
        return {
          rate,
          inverseRate: Math.round(1 / rate),
          source: provider.name,
          isFallback: false,
          updatedAt: new Date().toISOString()
        };
      }
    } catch {
      // Try next provider
    }
  }
  return null;
}

export function CurrencyProvider({ children }) {
  const { lang } = useLanguage();

  const [currency, setCurrencyState] = useState(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
      return saved === 'IDR' ? 'IDR' : 'RM';
    } catch {
      return 'RM';
    }
  });

  const [rateState, setRateState] = useState(() => {
    const cached = readCachedRate();
    if (cached) return cached;
    return {
      rate: DEFAULT_IDR_TO_MYR,
      inverseRate: Math.round(1 / DEFAULT_IDR_TO_MYR),
      source: 'fallback',
      isFallback: true,
      updatedAt: null,
      cachedAt: 0
    };
  });

  const setCurrency = useCallback((nextCurrency) => {
    const normalized = nextCurrency === 'IDR' ? 'IDR' : 'RM';
    setCurrencyState(normalized);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const cached = readCachedRate();
    const isFreshLive = cached && !cached.isFallback && Date.now() - cached.cachedAt < RATE_CACHE_TTL_MS;
    if (isFreshLive) return undefined;

    let cancelled = false;

    const loadExchangeRate = async () => {
      try {
        const res = await apiFetch('/public/exchange-rate');
        const serverRate = Number(res?.data?.rate);
        if (res?.success && isValidExchangeRate(serverRate) && !res.data.isFallback) {
          const payload = {
            rate: serverRate,
            inverseRate: Math.round(1 / serverRate),
            source: res.data.source || 'server',
            isFallback: false,
            updatedAt: res.data.updatedAt || new Date().toISOString()
          };
          saveCachedRate(payload);
          if (!cancelled) setRateState({ ...payload, cachedAt: Date.now() });
          return;
        }
      } catch {
        // Backend unavailable or returned fallback; try direct browser fetch below
      }

      const directLive = await fetchDirectFromBrowser();
      if (directLive) {
        saveCachedRate(directLive);
        if (!cancelled) setRateState({ ...directLive, cachedAt: Date.now() });
      }
    };

    loadExchangeRate();

    return () => {
      cancelled = true;
    };
  }, []);

  const convertPrice = useCallback(
    (idrAmount) => {
      if (currency === 'IDR') return parseFloat(idrAmount) || 0;
      return convertIdrToMyr(idrAmount, rateState.rate);
    },
    [currency, rateState.rate]
  );

  const convertToIdr = useCallback(
    (myrAmount) => convertMyrToIdr(myrAmount, rateState.rate),
    [rateState.rate]
  );

  const formatPrice = useCallback(
    (idrAmount, overrideLang) => {
      return formatCurrency(idrAmount, {
        currency,
        rate: rateState.rate,
        lang: overrideLang || lang
      });
    },
    [currency, rateState.rate, lang]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        rate: rateState.rate,
        inverseRate: rateState.inverseRate,
        isFallback: rateState.isFallback,
        rateSource: rateState.source,
        updatedAt: rateState.updatedAt,
        convertPrice,
        convertToIdr,
        formatPrice
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
