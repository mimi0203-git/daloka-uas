const DEFAULT_IDR_TO_MYR = 1 / 4444;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const FALLBACK_RETRY_MS = 5 * 60 * 1000; // 5 minutes before retrying upstream if offline
const FETCH_TIMEOUT_MS = 4000;

const PROVIDERS = [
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
    name: 'frankfurter.app',
    url: 'https://api.frankfurter.app/latest?from=IDR&to=MYR',
    extract: (json) => json?.rates?.MYR
  },
  {
    name: 'currency-api',
    url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/idr.json',
    extract: (json) => json?.idr?.myr
  }
];

let cachedResult = null;
let cacheExpiresAt = 0;
let lastLiveResult = null;
let inFlightPromise = null;

function isValidIdrToMyrRate(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0.00005 && rate < 0.01;
}

function buildPayload(rate, source, isFallback) {
  return {
    base: 'IDR',
    target: 'MYR',
    rate,
    inverseRate: Math.round(1 / rate),
    source,
    isFallback,
    updatedAt: new Date().toISOString()
  };
}

async function fetchFromProviders() {
  for (const provider of PROVIDERS) {
    try {
      const response = await fetch(provider.url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
      });
      if (!response.ok) continue;

      const json = await response.json();
      const rawRate = Number(provider.extract(json));
      if (isValidIdrToMyrRate(rawRate)) {
        return buildPayload(rawRate, provider.name, false);
      }
    } catch {
      // Try next exchange-rate provider
    }
  }
  return null;
}

/**
 * Resolve current IDR -> MYR exchange rate using live providers with in-memory caching
 * and automatic fallback when offline.
 */
async function getIdrToMyrRate({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedResult && now < cacheExpiresAt) {
    return cachedResult;
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    const live = await fetchFromProviders();
    if (live) {
      cachedResult = live;
      lastLiveResult = live;
      cacheExpiresAt = Date.now() + CACHE_TTL_MS;
      return live;
    }

    if (lastLiveResult) {
      const stale = { ...lastLiveResult, source: `${lastLiveResult.source} (cached)` };
      cachedResult = stale;
      cacheExpiresAt = Date.now() + FALLBACK_RETRY_MS;
      return stale;
    }

    const fallback = buildPayload(DEFAULT_IDR_TO_MYR, 'fallback', true);
    cachedResult = fallback;
    cacheExpiresAt = Date.now() + FALLBACK_RETRY_MS;
    return fallback;
  })();

  try {
    return await inFlightPromise;
  } finally {
    inFlightPromise = null;
  }
}

module.exports = {
  DEFAULT_IDR_TO_MYR,
  isValidIdrToMyrRate,
  getIdrToMyrRate
};
