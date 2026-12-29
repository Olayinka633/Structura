// Formatting & safe numeric helpers for STRUCTURA

export const CURRENCIES = {
  NGN: { code: 'NGN', symbol: '₦', name: 'Nigerian Naira (₦)', rateFromNGN: 1 },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar ($)', rateFromNGN: 1 / 1600 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound (£)', rateFromNGN: 1 / 2020 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro (€)', rateFromNGN: 1 / 1720 },
};

export function formatCurrency(amount, currencyCode = 'NGN', opts = {}) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `${CURRENCIES[currencyCode]?.symbol || '₦'}0`;
  const currency = CURRENCIES[currencyCode] || CURRENCIES.NGN;
  const converted = opts.alreadyConverted ? num : num * currency.rateFromNGN;
  const decimals = opts.decimals ?? (currencyCode === 'NGN' ? 0 : 2);
  const abs = Math.abs(converted);

  if (opts.compact) {
    if (abs >= 1e9) return `${converted < 0 ? '-' : ''}${currency.symbol}${(abs / 1e9).toFixed(2)}B`;
    if (abs >= 1e6) return `${converted < 0 ? '-' : ''}${currency.symbol}${(abs / 1e6).toFixed(2)}M`;
    if (abs >= 1e3) return `${converted < 0 ? '-' : ''}${currency.symbol}${(abs / 1e3).toFixed(1)}K`;
  }

  return `${converted < 0 ? '-' : ''}${currency.symbol}${abs.toLocaleString('en-NG', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatNumber(value, decimals = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(dateStr);
}

export function getInitials(name = 'User') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function parsePositive(val, allowZero = false) {
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  if (allowZero ? n < 0 : n <= 0) return null;
  return n;
}
