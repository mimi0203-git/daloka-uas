// API Service for Daloka Travel Agent Web App (Supports REST & GraphQL + Multi-language)

const TOKEN_KEY = 'daloka_auth_token';
const USER_KEY = 'daloka_auth_user';

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setAuthSession = (token, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearAuthSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

// Emit floating toast notification (visible above modals)
export const emitToast = (type, message) => {
  if (typeof window !== 'undefined' && message) {
    window.dispatchEvent(new CustomEvent('daloka:toast', { detail: { type, message } }));
  }
};

// Generic REST fetcher
export async function apiFetch(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const url = endpoint.startsWith('http') ? endpoint : `/api${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  try {
    const response = await fetch(url, { ...options, headers });
    const data = await response.json();

    if (!response.ok) {
      const errMsg = data.message || `Request failed with status ${response.status}`;
      if (isMutation) emitToast('error', errMsg);
      throw new Error(errMsg);
    }
    return data;
  } catch (err) {
    if (isMutation && err.name === 'TypeError') {
      emitToast('error', 'Koneksi ke server gagal. Periksa apakah backend sedang berjalan.');
    }
    throw err;
  }
}

// Generic GraphQL fetcher
export async function graphqlFetch(query, variables = {}) {
  const token = getStoredToken();
  const isMutation = typeof query === 'string' && query.trim().toLowerCase().startsWith('mutation');
  const response = await fetch('/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ query, variables })
  });

  const res = await response.json();
  if (res.errors && res.errors.length > 0) {
    const errMsg = res.errors[0].message;
    if (isMutation) emitToast('error', errMsg);
    throw new Error(errMsg);
  }
  return res.data;
}

export const DEFAULT_IDR_TO_MYR = 1 / 4444;

export function isValidExchangeRate(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0.00005 && rate < 0.01;
}

export function convertIdrToMyr(amount, rate = DEFAULT_IDR_TO_MYR) {
  const num = parseFloat(amount) || 0;
  const activeRate = isValidExchangeRate(rate) ? rate : DEFAULT_IDR_TO_MYR;
  return num * activeRate;
}

export function convertMyrToIdr(myrAmount, rate = DEFAULT_IDR_TO_MYR) {
  const num = parseFloat(myrAmount) || 0;
  const activeRate = isValidExchangeRate(rate) ? rate : DEFAULT_IDR_TO_MYR;
  return Math.round(num / activeRate);
}

// Format IDR Rupiah currency
export function formatRupiah(amount, lang = 'en') {
  const num = parseFloat(amount) || 0;
  if (lang === 'en') {
    return `IDR ${new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0
    }).format(num)}`;
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(num);
}

// Format amount in selected display currency ('RM' or 'IDR') from IDR base amount
export function formatCurrency(amount, { currency = 'RM', rate = DEFAULT_IDR_TO_MYR, lang = 'en' } = {}) {
  if (currency === 'IDR') {
    return formatRupiah(amount, lang);
  }
  const converted = convertIdrToMyr(amount, rate);
  if (converted === 0) return 'RM 0';
  const sign = converted < 0 ? '-' : '';
  const absConverted = Math.abs(converted);
  if (absConverted < 10) {
    return `${sign}RM ${new Intl.NumberFormat('en-MY', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(absConverted)}`;
  }
  return `${sign}RM ${new Intl.NumberFormat('en-MY', {
    maximumFractionDigits: 0
  }).format(Math.round(absConverted))}`;
}

// Format local Date as YYYY-MM-DD without UTC off-by-one shift
export function toLocalDateString(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Format Date localized
export function formatDate(dateStr, lang = 'en') {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  const locale = lang === 'id' ? 'id-ID' : 'en-US';
  return d.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Check permission helper for frontend UI elements
export function hasUserPermission(user, moduleName, action) {
  if (!user || !user.role) return false;
  if (user.role.name === 'MASTER_ADMIN' || user.role.name === 'Master Admin') {
    return true;
  }
  let perms = user.role.permissions;
  if (typeof perms === 'string') {
    try {
      perms = JSON.parse(perms);
    } catch {
      perms = {};
    }
  }
  if (!perms || !perms[moduleName]) return false;
  return !!perms[moduleName][action];
}

// Single source of truth for fallback WhatsApp number
export const DEFAULT_WHATSAPP_NUMBER = '6285364293214';

// Resolve clean digits-only WhatsApp number from settings object or raw string
export function getWhatsAppNumber(settingsOrNumber) {
  const raw = typeof settingsOrNumber === 'string'
    ? settingsOrNumber
    : settingsOrNumber?.whatsapp_number;
  const clean = (raw || DEFAULT_WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  return clean || DEFAULT_WHATSAPP_NUMBER;
}

// Build a wa.me URL with optional prefilled message
export function getWhatsAppUrl(settingsOrNumber, text = '') {
  const cleanNumber = getWhatsAppNumber(settingsOrNumber);
  return text
    ? `https://wa.me/${cleanNumber}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${cleanNumber}`;
}

// Helper to construct WhatsApp booking link with language & currency support
export function generateWhatsAppLink(
  whatsappNumber,
  packageName,
  dateStr,
  operationalHours,
  price,
  lang = 'en',
  currencyOptions = null
) {
  const formattedPrice = currencyOptions?.currency
    ? formatCurrency(price, {
        currency: currencyOptions.currency,
        rate: currencyOptions.rate ?? DEFAULT_IDR_TO_MYR,
        lang
      })
    : formatRupiah(price, lang);

  let text = '';
  if (lang === 'en') {
    text = `Hello Admin Daloka Travel! I am interested in booking an open trip:

*Tour Package:* ${packageName || '-'}
*Departure Date:* ${dateStr || '-'}
*Operating Hours:* ${operationalHours || '-'}
*Price:* ${formattedPrice} / person

Please provide the latest slot availability and booking instructions. Thank you!`;
  } else {
    text = `Halo Admin Daloka Travel! Saya tertarik melakukan pemesanan open trip:

*Paket Wisata:* ${packageName || '-'}
*Tanggal Keberangkatan:* ${dateStr || '-'}
*Jam Operasional:* ${operationalHours || '-'}
*Harga Paket:* ${formattedPrice} / peserta

Mohon info ketersediaan slot terkini dan instruksi langkah pemesanannya ya. Terima kasih!`;
  }

  return getWhatsAppUrl(whatsappNumber, text);
}

// Normalize Instagram handle or URL safely into { handle, url }
export function parseInstagramInfo(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
      const slug = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
      return {
        handle: slug ? `@${slug}` : parsed.hostname,
        url: parsed.href
      };
    } catch {
      return null;
    }
  }

  const cleanHandle = value.replace(/^@+/, '').replace(/^instagram\.com\//i, '').replace(/\/+$/, '').trim();
  if (!cleanHandle) return null;
  return {
    handle: `@${cleanHandle}`,
    url: `https://instagram.com/${encodeURIComponent(cleanHandle)}`
  };
}

// Resolve effective departure schedule (uses per-customer reschedule override if present)
export function getEffectiveSchedule(booking) {
  const base = booking?.schedule || {};
  const isRescheduled = Boolean(booking?.custom_schedule_date);
  return {
    schedule_date: booking?.custom_schedule_date || base.schedule_date || null,
    start_time: booking?.custom_start_time || base.start_time || null,
    end_time: booking?.custom_end_time || base.end_time || null,
    reschedule_note: booking?.reschedule_note || '',
    is_rescheduled: isRescheduled
  };
}
